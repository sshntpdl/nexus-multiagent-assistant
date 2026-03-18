// src/types/index.ts

// ─── Agent Types ────────────────────────────────────────────────────────────

export type AgentType =
  | "supervisor"
  | "researcher"
  | "writer"
  | "calculator"
  | "scheduler";

export type AgentStatus =
  | "idle"
  | "running"
  | "waiting_approval"
  | "completed"
  | "failed";

export interface AgentConfig {
  type: AgentType;
  name: string;
  description: string;
  color: string;
  bgColor: string;
  icon: string;
  capabilities: string[];
}

// ─── Graph State ─────────────────────────────────────────────────────────────

export interface GraphState {
  messages: GraphMessage[];
  currentAgent: AgentType | null;
  agentSteps: AgentStep[];
  pendingApproval: ApprovalRequest | null;
  finalAnswer: string | null;
  sessionId: string;
  iterationCount: number;
  maxIterations: number;
  error: string | null;
}

export interface GraphMessage {
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  name?: string;
  toolCallId?: string;
}

// ─── Agent Steps (Execution Trace) ──────────────────────────────────────────

export type StepType =
  | "routing"
  | "thinking"
  | "tool_call"
  | "tool_result"
  | "approval_request"
  | "approval_response"
  | "response"
  | "error"
  | "complete";

export interface AgentStep {
  id: string;
  agentType: AgentType;
  stepType: StepType;
  content: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
  toolOutput?: unknown;
  timestamp: number;
  durationMs?: number;
  status: "running" | "completed" | "failed";
  metadata?: Record<string, unknown>;
}

// ─── Approval ────────────────────────────────────────────────────────────────

export interface ApprovalRequest {
  id: string;
  agentType: AgentType;
  action: string;
  description: string;
  payload?: Record<string, unknown>;
  createdAt: number;
}

export type ApprovalResponse = "approved" | "rejected";

// ─── Chat / Messages ─────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  agentSteps?: AgentStep[];
  timestamp: number;
  isStreaming?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
  lastMessage?: string;
}

// ─── Streaming Events ────────────────────────────────────────────────────────

export type StreamEventType =
  | "agent_start"
  | "agent_step"
  | "agent_complete"
  | "approval_needed"
  | "approval_resolved"
  | "text_delta"
  | "final_answer"
  | "error"
  | "paused"
  | "done";

export interface StreamEvent {
  type: StreamEventType;
  data: unknown;
  timestamp: number;
}

export interface AgentStartEvent {
  agentType: AgentType;
  sessionId: string;
}

export interface AgentStepEvent {
  step: AgentStep;
}

export interface ApprovalNeededEvent {
  request: ApprovalRequest;
}

export interface TextDeltaEvent {
  delta: string;
  accumulated: string;
}

export interface FinalAnswerEvent {
  answer: string;
  agentSteps: AgentStep[];
  sessionId: string;
}

export interface ErrorEvent {
  message: string;
  agentType?: AgentType;
}

// ─── Tool Definitions ────────────────────────────────────────────────────────

export interface ToolDefinition {
  name: string;
  description: string;
  agentType: AgentType;
  icon: string;
}

// ─── API Request/Response ─────────────────────────────────────────────────────

export interface ChatRequest {
  message: string;
  conversationId?: string;
  sessionId?: string;
  approvalResponse?: {
    requestId: string;
    decision: ApprovalResponse;
  };
}

export interface ChatApiResponse {
  conversationId: string;
  sessionId: string;
  messageId: string;
}
