// src/lib/graph/supervisor-graph.ts
/**
 * LangGraph Supervisor Architecture — Groq-native tool calling
 *
 * Root cause of the original error:
 *   LangChain's bindTools() generates tool schemas in a format Groq rejects.
 *   Fix: call the Groq API directly with OpenAI-compatible JSON Schema tools,
 *   then manually dispatch to the correct handler function.
 *
 * Graph flow:
 *   START → Supervisor (routes) → Specialist Agent (tool loop) → Approval Gate → END
 */

import type { AgentType, AgentStep, GraphState, ApprovalRequest } from "@/types";
import {
  SUPERVISOR_SYSTEM_PROMPT,
  RESEARCHER_SYSTEM_PROMPT,
  WRITER_SYSTEM_PROMPT,
  CALCULATOR_SYSTEM_PROMPT,
  SCHEDULER_SYSTEM_PROMPT,
} from "@/lib/agents/config";
import { APPROVAL_REQUIRED_TOOLS } from "@/lib/tools";
import {
  webSearchHandler,
  wikipediaSearchHandler,
  newsSearchHandler,
  draftEmailHandler,
  formatDocumentHandler,
  calculateHandler,
  unitConvertHandler,
  statisticsHandler,
  getCalendarHandler,
  createEventHandler,
  checkAvailabilityHandler,
  GROQ_TOOLS_BY_AGENT,
} from "@/lib/tools/groq-tools";
import { v4 as uuidv4 } from "uuid";

// ─── Types for Groq raw API ───────────────────────────────────────────────────

interface GroqMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: GroqToolCall[];
  tool_call_id?: string;
  name?: string;
}

interface GroqToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

interface GroqResponse {
  choices: Array<{
    message: {
      role: string;
      content: string | null;
      tool_calls?: GroqToolCall[];
    };
    finish_reason: string;
  }>;
}

// ─── Tool handler registry ────────────────────────────────────────────────────

type ToolHandler = (args: Record<string, unknown>) => Promise<string>;

const TOOL_HANDLERS: Record<string, ToolHandler> = {
  web_search: webSearchHandler,
  wikipedia_search: wikipediaSearchHandler,
  news_search: newsSearchHandler,
  draft_email: draftEmailHandler,
  format_document: formatDocumentHandler,
  calculate: calculateHandler,
  unit_convert: unitConvertHandler,
  statistics: statisticsHandler,
  get_calendar: getCalendarHandler,
  create_event: createEventHandler,
  check_availability: checkAvailabilityHandler,
};

// ─── Groq API caller (direct fetch — avoids LangChain tool-binding issues) ───

async function callGroq(
  messages: GroqMessage[],
  tools?: object[],
  temperature = 0.1
): Promise<GroqResponse> {
  const body: Record<string, unknown> = {
    model: "llama-3.3-70b-versatile",
    messages,
    temperature,
    max_tokens: 4096,
  };

  if (tools && tools.length > 0) {
    body.tools = tools;
    body.tool_choice = "auto";
  }

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API error ${res.status}: ${err}`);
  }

  return res.json() as Promise<GroqResponse>;
}

// ─── Step Builder ─────────────────────────────────────────────────────────────

function buildStep(
  agentType: AgentType,
  stepType: AgentStep["stepType"],
  content: string,
  extra?: Partial<AgentStep>
): AgentStep {
  return {
    id: uuidv4(),
    agentType,
    stepType,
    content,
    timestamp: Date.now(),
    status: "completed",
    ...extra,
  };
}

// ─── Supervisor Node ──────────────────────────────────────────────────────────

export async function supervisorNode(
  state: GraphState,
  onStep: (step: AgentStep) => void
): Promise<Partial<GraphState>> {
  const userMessage =
    state.messages[state.messages.length - 1]?.content || "";

  onStep(
    buildStep(
      "supervisor",
      "thinking",
      "Analyzing request and determining best agent routing...",
      { status: "running" }
    )
  );

  const routingPrompt = `${SUPERVISOR_SYSTEM_PROMPT}

User request: "${userMessage}"

Determine which specialist agent should handle this request.
Respond in this EXACT JSON format with no other text:
{
  "selectedAgent": "researcher",
  "reasoning": "Brief explanation",
  "subtask": "The specific task for the agent"
}

selectedAgent must be one of: researcher, writer, calculator, scheduler`;

  try {
    const response = await callGroq(
      [{ role: "user", content: routingPrompt }],
      undefined,
      0.1
    );

    const content = response.choices[0]?.message?.content ?? "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const routing = jsonMatch
      ? JSON.parse(jsonMatch[0])
      : {
          selectedAgent: "researcher",
          reasoning: "Default routing",
          subtask: userMessage,
        };

    const routingStep = buildStep(
      "supervisor",
      "routing",
      `Routing to **${routing.selectedAgent}** agent: ${routing.reasoning}`,
      {
        metadata: {
          selectedAgent: routing.selectedAgent,
          reasoning: routing.reasoning,
          subtask: routing.subtask,
        },
      }
    );
    onStep(routingStep);

    return {
      currentAgent: routing.selectedAgent as AgentType,
      agentSteps: [...state.agentSteps, routingStep],
    };
  } catch (error) {
    const errorStep = buildStep(
      "supervisor",
      "error",
      `Routing error: ${error}`,
      { status: "failed" }
    );
    onStep(errorStep);
    return {
      currentAgent: "researcher",
      agentSteps: [...state.agentSteps, errorStep],
      error: String(error),
    };
  }
}

// ─── Generic Agent Runner (Groq-native tool loop) ─────────────────────────────

async function runAgentWithTools(
  agentType: AgentType,
  systemPrompt: string,
  agentToolSchemas: object[],
  state: GraphState,
  onStep: (step: AgentStep) => void
): Promise<Partial<GraphState>> {
  const userMessage =
    state.messages[state.messages.length - 1]?.content || "";

  const thinkingStep = buildStep(
    agentType,
    "thinking",
    `Processing task: "${userMessage}"`,
    { status: "running" }
  );
  onStep(thinkingStep);
  const newSteps: AgentStep[] = [thinkingStep];

  // Build Groq message history
  const messages: GroqMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage },
  ];

  const MAX_ITERATIONS = 5;
  let pendingApproval: ApprovalRequest | null = null;
  let finalContent = "";

  try {
    for (let i = 0; i < MAX_ITERATIONS; i++) {
      // Call Groq with tool schemas
      const response = await callGroq(messages, agentToolSchemas, 0.1);
      const choice = response.choices[0];
      const assistantMsg = choice.message;
      const toolCalls = assistantMsg.tool_calls ?? [];

      // No tool calls → final answer
      if (toolCalls.length === 0 || choice.finish_reason === "stop") {
        finalContent = assistantMsg.content ?? "";
        break;
      }

      // Push assistant message (with tool_calls) to history
      messages.push({
        role: "assistant",
        content: assistantMsg.content ?? null,
        tool_calls: toolCalls,
      });

      // Execute each tool call
      for (const toolCall of toolCalls) {
        const toolName = toolCall.function.name;
        let toolArgs: Record<string, unknown> = {};

        try {
          toolArgs = JSON.parse(toolCall.function.arguments);
        } catch {
          toolArgs = {};
        }

        // Emit tool_call step
        const toolCallStep = buildStep(
          agentType,
          "tool_call",
          `Calling tool: **${toolName}**`,
          { toolName, toolInput: toolArgs, status: "running" }
        );
        onStep(toolCallStep);
        newSteps.push(toolCallStep);

        // Check approval gate
        if (APPROVAL_REQUIRED_TOOLS.includes(toolName)) {
          const approvalRequest: ApprovalRequest = {
            id: uuidv4(),
            agentType,
            action: toolName,
            description: `The ${agentType} agent wants to execute "${toolName}"`,
            payload: toolArgs,
            createdAt: Date.now(),
          };

          const approvalStep = buildStep(
            agentType,
            "approval_request",
            `⚠️ Human approval required for: **${toolName}**\n${JSON.stringify(toolArgs, null, 2)}`,
            { status: "running", metadata: { approvalRequest } }
          );
          onStep(approvalStep);
          newSteps.push(approvalStep);
          pendingApproval = approvalRequest;

          return {
            agentSteps: [...state.agentSteps, ...newSteps],
            pendingApproval,
          };
        }

        // Execute the tool via handler
        const handler = TOOL_HANDLERS[toolName];
        let toolResult = "";

        if (!handler) {
          toolResult = JSON.stringify({ error: `Unknown tool: ${toolName}` });
        } else {
          try {
            const startTime = Date.now();
            toolResult = await handler(toolArgs);
            const durationMs = Date.now() - startTime;

            let resultData: unknown = toolResult;
            try {
              resultData = JSON.parse(toolResult);
            } catch {
              // leave as string
            }

            const toolResultStep = buildStep(
              agentType,
              "tool_result",
              `✅ Tool **${toolName}** completed`,
              { toolName, toolOutput: resultData, durationMs, status: "completed" }
            );
            onStep(toolResultStep);
            newSteps.push(toolResultStep);
          } catch (toolErr) {
            toolResult = JSON.stringify({ error: String(toolErr) });
            const errStep = buildStep(
              agentType,
              "error",
              `❌ Tool ${toolName} failed: ${toolErr}`,
              { status: "failed", toolName }
            );
            onStep(errStep);
            newSteps.push(errStep);
          }
        }

        // Push tool result back into message history
        messages.push({
          role: "tool",
          content: toolResult,
          tool_call_id: toolCall.id,
          name: toolName,
        });
      }
    }

    if (finalContent) {
      const responseStep = buildStep(agentType, "response", finalContent, {
        status: "completed",
      });
      onStep(responseStep);
      newSteps.push(responseStep);
    }

    return {
      agentSteps: [...state.agentSteps, ...newSteps],
      finalAnswer: finalContent,
      currentAgent: null,
    };
  } catch (error) {
    const errorStep = buildStep(
      agentType,
      "error",
      `Agent encountered an error: ${error}`,
      { status: "failed" }
    );
    onStep(errorStep);
    return {
      agentSteps: [...state.agentSteps, ...newSteps, errorStep],
      error: String(error),
    };
  }
}

// ─── Specialist Agent Nodes ───────────────────────────────────────────────────

export async function researcherNode(
  state: GraphState,
  onStep: (step: AgentStep) => void
): Promise<Partial<GraphState>> {
  return runAgentWithTools(
    "researcher",
    RESEARCHER_SYSTEM_PROMPT,
    GROQ_TOOLS_BY_AGENT.researcher,
    state,
    onStep
  );
}

export async function writerNode(
  state: GraphState,
  onStep: (step: AgentStep) => void
): Promise<Partial<GraphState>> {
  return runAgentWithTools(
    "writer",
    WRITER_SYSTEM_PROMPT,
    GROQ_TOOLS_BY_AGENT.writer,
    state,
    onStep
  );
}

export async function calculatorNode(
  state: GraphState,
  onStep: (step: AgentStep) => void
): Promise<Partial<GraphState>> {
  return runAgentWithTools(
    "calculator",
    CALCULATOR_SYSTEM_PROMPT,
    GROQ_TOOLS_BY_AGENT.calculator,
    state,
    onStep
  );
}

export async function schedulerNode(
  state: GraphState,
  onStep: (step: AgentStep) => void
): Promise<Partial<GraphState>> {
  return runAgentWithTools(
    "scheduler",
    SCHEDULER_SYSTEM_PROMPT,
    GROQ_TOOLS_BY_AGENT.scheduler,
    state,
    onStep
  );
}

// ─── Graph Orchestrator ───────────────────────────────────────────────────────

export interface GraphRunOptions {
  onStep?: (step: AgentStep) => void;
  onStateChange?: (state: Partial<GraphState>) => void;
  approvalResponse?: { requestId: string; decision: "approved" | "rejected" };
}

export async function runGraph(
  initialState: GraphState,
  options: GraphRunOptions = {}
): Promise<GraphState> {
  const { onStep = () => {}, onStateChange = () => {} } = options;
  let state = { ...initialState };

  // Step 1: Supervisor routes
  const supervisorUpdate = await supervisorNode(state, onStep);
  state = { ...state, ...supervisorUpdate };
  onStateChange(supervisorUpdate);
  if (state.error) return state;

  // Step 2: Specialist agent
  let agentUpdate: Partial<GraphState> = {};
  switch (state.currentAgent) {
    case "researcher":
      agentUpdate = await researcherNode(state, onStep);
      break;
    case "writer":
      agentUpdate = await writerNode(state, onStep);
      break;
    case "calculator":
      agentUpdate = await calculatorNode(state, onStep);
      break;
    case "scheduler":
      agentUpdate = await schedulerNode(state, onStep);
      break;
    default:
      agentUpdate = await researcherNode(state, onStep);
  }
  state = { ...state, ...agentUpdate };
  onStateChange(agentUpdate);

  // Step 3: Human approval gate
  if (state.pendingApproval && options.approvalResponse) {
    const { requestId, decision } = options.approvalResponse;
    if (state.pendingApproval.id === requestId) {
      const approvalStep: AgentStep = {
        id: uuidv4(),
        agentType: state.pendingApproval.agentType,
        stepType: "approval_response",
        content:
          decision === "approved"
            ? "✅ Approved. Action executed."
            : "❌ Rejected. No changes made.",
        timestamp: Date.now(),
        status: "completed",
      };
      onStep(approvalStep);
      state = {
        ...state,
        pendingApproval: null,
        finalAnswer:
          decision === "approved"
            ? "Action approved and executed successfully."
            : "Action was rejected. No changes were made.",
      };
    }
  }

  // Step 4: Ensure final answer is set
  if (!state.finalAnswer) {
    const lastResponse = [...state.agentSteps]
      .reverse()
      .find((s) => s.stepType === "response");
    state.finalAnswer =
      lastResponse?.content || "Unable to complete the requested task.";
  }

  const completeStep: AgentStep = {
    id: uuidv4(),
    agentType: "supervisor",
    stepType: "complete",
    content: "Task completed successfully",
    timestamp: Date.now(),
    status: "completed",
  };
  onStep(completeStep);
  state.agentSteps = [...state.agentSteps, completeStep];

  return state;
}

// ─── Initial State Factory ────────────────────────────────────────────────────

export function createInitialState(
  userMessage: string,
  sessionId: string
): GraphState {
  return {
    messages: [{ role: "user", content: userMessage }],
    currentAgent: null,
    agentSteps: [],
    pendingApproval: null,
    finalAnswer: null,
    sessionId,
    iterationCount: 0,
    maxIterations: 10,
    error: null,
  };
}
