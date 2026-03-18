// src/lib/graph/supervisor-graph.ts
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

// ── Groq types ────────────────────────────────────────────────────────────────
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
  function: { name: string; arguments: string };
}
interface GroqResponse {
  choices: Array<{
    message: { role: string; content: string | null; tool_calls?: GroqToolCall[] };
    finish_reason: string;
  }>;
}

// ── Tool handler registry ─────────────────────────────────────────────────────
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

// ── Groq API call ─────────────────────────────────────────────────────────────
async function callGroq(messages: GroqMessage[], tools?: object[], temperature = 0.1): Promise<GroqResponse> {
  const body: Record<string, unknown> = { model: "llama-3.3-70b-versatile", messages, temperature, max_tokens: 4096 };
  if (tools && tools.length > 0) { body.tools = tools; body.tool_choice = "auto"; }
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Groq API ${res.status}: ${await res.text()}`);
  return res.json() as Promise<GroqResponse>;
}

// ── Step builder ──────────────────────────────────────────────────────────────
function buildStep(agentType: AgentType, stepType: AgentStep["stepType"], content: string, extra?: Partial<AgentStep>): AgentStep {
  return { id: uuidv4(), agentType, stepType, content, timestamp: Date.now(), status: "completed", ...extra };
}

// ── Supervisor node ───────────────────────────────────────────────────────────
export async function supervisorNode(state: GraphState, onStep: (s: AgentStep) => void): Promise<Partial<GraphState>> {
  const userMessage = state.messages[state.messages.length - 1]?.content || "";
  onStep(buildStep("supervisor", "thinking", "Analysing request and selecting agent…", { status: "running" }));
  const routingPrompt = `${SUPERVISOR_SYSTEM_PROMPT}\n\nUser request: "${userMessage}"\n\nRespond ONLY with this JSON object, no other text:\n{"selectedAgent":"researcher","reasoning":"brief reason","subtask":"what to do"}\nselectedAgent must be one of: researcher, writer, calculator, scheduler`;
  try {
    const response = await callGroq([{ role: "user", content: routingPrompt }]);
    const content = response.choices[0]?.message?.content ?? "";
    const match = content.match(/\{[\s\S]*\}/);
    const routing = match ? JSON.parse(match[0]) : { selectedAgent: "researcher", reasoning: "Default", subtask: userMessage };
    const step = buildStep("supervisor", "routing", `Routing to **${routing.selectedAgent}**: ${routing.reasoning}`, { metadata: routing });
    onStep(step);
    return { currentAgent: routing.selectedAgent as AgentType, agentSteps: [...state.agentSteps, step] };
  } catch (error) {
    const step = buildStep("supervisor", "error", `Routing error: ${error}`, { status: "failed" });
    onStep(step);
    return { currentAgent: "researcher", agentSteps: [...state.agentSteps, step], error: String(error) };
  }
}

// ── Agent tool loop ───────────────────────────────────────────────────────────
async function runAgentWithTools(
  agentType: AgentType, systemPrompt: string, agentToolSchemas: object[],
  state: GraphState, onStep: (s: AgentStep) => void
): Promise<Partial<GraphState>> {
  const userMessage = state.messages[state.messages.length - 1]?.content || "";
  const thinkingStep = buildStep(agentType, "thinking", `Processing: "${userMessage}"`, { status: "running" });
  onStep(thinkingStep);
  const newSteps: AgentStep[] = [thinkingStep];
  const messages: GroqMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage },
  ];
  let finalContent = "";
  try {
    for (let i = 0; i < 5; i++) {
      const response = await callGroq(messages, agentToolSchemas, 0.1);
      const choice = response.choices[0];
      const assistantMsg = choice.message;
      const toolCalls = assistantMsg.tool_calls ?? [];
      if (toolCalls.length === 0 || choice.finish_reason === "stop") {
        finalContent = assistantMsg.content ?? "";
        break;
      }
      messages.push({ role: "assistant", content: assistantMsg.content ?? null, tool_calls: toolCalls });
      for (const toolCall of toolCalls) {
        const toolName = toolCall.function.name;
        let toolArgs: Record<string, unknown> = {};
        try { toolArgs = JSON.parse(toolCall.function.arguments); } catch { toolArgs = {}; }
        const toolCallStep = buildStep(agentType, "tool_call", `Calling: **${toolName}**`, { toolName, toolInput: toolArgs, status: "running" });
        onStep(toolCallStep);
        newSteps.push(toolCallStep);

        // ── APPROVAL GATE ──────────────────────────────────────────────────────
        if (APPROVAL_REQUIRED_TOOLS.includes(toolName)) {
          // Store everything needed to resume: the tool name, args, the full
          // message history up to this point, and the tool call ID for Groq.
          const approvalRequest: ApprovalRequest = {
            id: uuidv4(),
            agentType,
            action: toolName,
            description: `The ${agentType} agent wants to execute "${toolName}"`,
            payload: toolArgs,
            createdAt: Date.now(),
            // Store resume context so the approval path can continue correctly
            _resumeContext: {
              systemPrompt,
              agentToolSchemas,
              messages: [...messages, { role: "assistant" as const, content: assistantMsg.content ?? null, tool_calls: toolCalls }],
              toolCallId: toolCall.id,
              toolName,
              toolArgs,
            },
          } as ApprovalRequest & { _resumeContext: unknown };
          const approvalStep = buildStep(agentType, "approval_request", `Waiting for approval to call: ${toolName}`, { status: "running", metadata: { approvalRequest } });
          onStep(approvalStep);
          newSteps.push(approvalStep);
          return { agentSteps: [...state.agentSteps, ...newSteps], pendingApproval: approvalRequest };
        }

        // Execute tool normally
        const handler = TOOL_HANDLERS[toolName];
        let toolResult = "";
        try {
          const start = Date.now();
          toolResult = handler ? await handler(toolArgs) : JSON.stringify({ error: `Unknown tool: ${toolName}` });
          const durationMs = Date.now() - start;
          let resultData: unknown = toolResult;
          try { resultData = JSON.parse(toolResult); } catch { /* leave as string */ }
          const resultStep = buildStep(agentType, "tool_result", `✅ ${toolName} completed`, { toolName, toolOutput: resultData, durationMs, status: "completed" });
          onStep(resultStep);
          newSteps.push(resultStep);
        } catch (toolErr) {
          toolResult = JSON.stringify({ error: String(toolErr) });
          const errStep = buildStep(agentType, "error", `❌ ${toolName} failed: ${toolErr}`, { status: "failed", toolName });
          onStep(errStep);
          newSteps.push(errStep);
        }
        messages.push({ role: "tool", content: toolResult, tool_call_id: toolCall.id, name: toolName });
      }
    }
    if (finalContent) {
      const responseStep = buildStep(agentType, "response", finalContent, { status: "completed" });
      onStep(responseStep);
      newSteps.push(responseStep);
    }
    return { agentSteps: [...state.agentSteps, ...newSteps], finalAnswer: finalContent, currentAgent: null };
  } catch (error) {
    const errStep = buildStep(agentType, "error", `Agent error: ${error}`, { status: "failed" });
    onStep(errStep);
    return { agentSteps: [...state.agentSteps, ...newSteps, errStep], error: String(error) };
  }
}

// ── Specialist nodes ──────────────────────────────────────────────────────────
export async function researcherNode(state: GraphState, onStep: (s: AgentStep) => void) {
  return runAgentWithTools("researcher", RESEARCHER_SYSTEM_PROMPT, GROQ_TOOLS_BY_AGENT.researcher, state, onStep);
}
export async function writerNode(state: GraphState, onStep: (s: AgentStep) => void) {
  return runAgentWithTools("writer", WRITER_SYSTEM_PROMPT, GROQ_TOOLS_BY_AGENT.writer, state, onStep);
}
export async function calculatorNode(state: GraphState, onStep: (s: AgentStep) => void) {
  return runAgentWithTools("calculator", CALCULATOR_SYSTEM_PROMPT, GROQ_TOOLS_BY_AGENT.calculator, state, onStep);
}
export async function schedulerNode(state: GraphState, onStep: (s: AgentStep) => void) {
  return runAgentWithTools("scheduler", SCHEDULER_SYSTEM_PROMPT, GROQ_TOOLS_BY_AGENT.scheduler, state, onStep);
}

// ── Graph options ─────────────────────────────────────────────────────────────
export interface GraphRunOptions {
  onStep?: (step: AgentStep) => void;
  onStateChange?: (update: Partial<GraphState>) => void;
  approvalResponse?: { requestId: string; decision: "approved" | "rejected" };
  pendingApprovalContext?: ApprovalRequest; // passed back on resume
}

// ── APPROVAL RESUME: execute approved tool and get final answer ───────────────
async function resumeAfterApproval(
  approval: ApprovalRequest,
  decision: "approved" | "rejected",
  state: GraphState,
  onStep: (s: AgentStep) => void
): Promise<GraphState> {
  const ctx = (approval as ApprovalRequest & { _resumeContext?: {
    systemPrompt: string; agentToolSchemas: object[];
    messages: GroqMessage[]; toolCallId: string;
    toolName: string; toolArgs: Record<string, unknown>;
  } })._resumeContext;

  const agentType = approval.agentType;

  if (decision === "rejected") {
    const step = buildStep(agentType, "approval_response", "Action rejected by user. No changes made.", { status: "completed" });
    onStep(step);
    return {
      ...state,
      pendingApproval: null,
      finalAnswer: "Action was rejected. No changes were made.",
      agentSteps: [...state.agentSteps, step],
    };
  }

  // Approved — execute the tool, then let the LLM finish
  const approvedStep = buildStep(agentType, "approval_response", `✅ Approved — executing **${approval.action}**`, { status: "completed" });
  onStep(approvedStep);
  const newSteps: AgentStep[] = [approvedStep];

  const toolName = approval.action;
  const toolArgs = approval.payload as Record<string, unknown>;
  const handler = TOOL_HANDLERS[toolName];

  let toolResult = "";
  try {
    const start = Date.now();
    toolResult = handler ? await handler(toolArgs) : JSON.stringify({ error: `Unknown tool: ${toolName}` });
    const durationMs = Date.now() - start;
    let resultData: unknown = toolResult;
    try { resultData = JSON.parse(toolResult); } catch { /* leave as string */ }
    const resultStep = buildStep(agentType, "tool_result", `✅ ${toolName} executed successfully`, { toolName, toolOutput: resultData, durationMs, status: "completed" });
    onStep(resultStep);
    newSteps.push(resultStep);
  } catch (toolErr) {
    toolResult = JSON.stringify({ error: String(toolErr) });
    const errStep = buildStep(agentType, "error", `❌ ${toolName} failed: ${toolErr}`, { status: "failed", toolName });
    onStep(errStep);
    newSteps.push(errStep);
  }

  // Continue the LLM conversation with the tool result so we get a natural final answer
  let finalContent = `The ${toolName} action was completed successfully. Here are the details:\n\n${toolResult}`;
  try {
    if (ctx) {
      const resumeMessages: GroqMessage[] = [
        ...ctx.messages,
        { role: "tool", content: toolResult, tool_call_id: ctx.toolCallId, name: toolName },
      ];
      const response = await callGroq(resumeMessages, ctx.agentToolSchemas, 0.1);
      const content = response.choices[0]?.message?.content;
      if (content) finalContent = content;
    }
  } catch (err) {
    console.warn("Resume LLM call failed, using fallback answer:", err);
  }

  const responseStep = buildStep(agentType, "response", finalContent, { status: "completed" });
  onStep(responseStep);
  newSteps.push(responseStep);

  const completeStep = buildStep("supervisor", "complete", "Task completed", { status: "completed" });
  onStep(completeStep);
  newSteps.push(completeStep);

  return {
    ...state,
    pendingApproval: null,
    finalAnswer: finalContent,
    agentSteps: [...state.agentSteps, ...newSteps],
  };
}

// ── Main graph orchestrator ───────────────────────────────────────────────────
export async function runGraph(initialState: GraphState, options: GraphRunOptions = {}): Promise<GraphState> {
  const { onStep = () => {}, onStateChange = () => {}, approvalResponse, pendingApprovalContext } = options;
  let state = { ...initialState };

  // ── APPROVAL RESUME PATH ───────────────────────────────────────────────────
  // If an approvalResponse is provided together with the original approval context,
  // skip the supervisor+agent entirely and just execute/reject the approved action.
  if (approvalResponse && pendingApprovalContext) {
    return resumeAfterApproval(pendingApprovalContext, approvalResponse.decision, state, onStep);
  }

  // ── NORMAL PATH ───────────────────────────────────────────────────────────
  // Step 1: Supervisor routes
  const supervisorUpdate = await supervisorNode(state, onStep);
  state = { ...state, ...supervisorUpdate };
  onStateChange(supervisorUpdate);
  if (state.error) return state;

  // Step 2: Specialist agent runs
  let agentUpdate: Partial<GraphState> = {};
  switch (state.currentAgent) {
    case "researcher": agentUpdate = await researcherNode(state, onStep); break;
    case "writer":     agentUpdate = await writerNode(state, onStep); break;
    case "calculator": agentUpdate = await calculatorNode(state, onStep); break;
    case "scheduler":  agentUpdate = await schedulerNode(state, onStep); break;
    default:           agentUpdate = await researcherNode(state, onStep);
  }
  state = { ...state, ...agentUpdate };
  onStateChange(agentUpdate);

  // If agent suspended for approval, return immediately — no finalAnswer
  if (state.pendingApproval) return state;

  // Step 3: Ensure final answer
  if (!state.finalAnswer) {
    const lastResponse = [...state.agentSteps].reverse().find((s) => s.stepType === "response");
    state.finalAnswer = lastResponse?.content || "I was unable to complete the task.";
  }

  const completeStep = buildStep("supervisor", "complete", "Task completed", { status: "completed" });
  onStep(completeStep);
  state.agentSteps = [...state.agentSteps, completeStep];
  return state;
}

// ── Initial state ─────────────────────────────────────────────────────────────
export function createInitialState(userMessage: string, sessionId: string): GraphState {
  return {
    messages: [{ role: "user", content: userMessage }],
    currentAgent: null, agentSteps: [], pendingApproval: null,
    finalAnswer: null, sessionId, iterationCount: 0, maxIterations: 10, error: null,
  };
}
