// src/hooks/useChat.ts
"use client";

import { useCallback, useRef } from "react";
import { useAppStore } from "@/store";
import type { StreamEvent, AgentStep, AgentType, ApprovalRequest, ApprovalResponse, Conversation } from "@/types";

export function useChat() {
  const {
    messages, agentSteps, isProcessing, currentAgent, streamingText, pendingApproval,
    sessionId, activeConversationId,
    addMessage, updateMessage, addAgentStep, clearAgentSteps,
    setCurrentAgent, setProcessing, setPendingApproval,
    setStreamingText, appendStreamingText, addConversation, startNewConversation,
    pendingApprovalContext,
  } = useAppStore();

  const abortRef            = useRef<AbortController | null>(null);
  const assistantMsgIdRef   = useRef<string | null>(null);
  const pendingUserMsgRef   = useRef<string>("");
  const pendingConvIdRef    = useRef<string | null>(null);

  // ── Core SSE streamer ──────────────────────────────────────────────────────
  const streamRequest = useCallback(async (opts: {
    message: string;
    conversationId: string;
    approvalResponse?: { requestId: string; decision: ApprovalResponse };
    pendingApprovalContext?: ApprovalRequest | null;
  }) => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    const accumulatedSteps: AgentStep[] = [];

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: opts.message,
          conversationId: opts.conversationId,
          sessionId,
          approvalResponse: opts.approvalResponse,
          pendingApprovalContext: opts.pendingApprovalContext, // send context to server
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!res.body) throw new Error("No response body");

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          let event: StreamEvent;
          try { event = JSON.parse(line.slice(6)); } catch { continue; }

          switch (event.type) {
            case "agent_start": {
              const d = event.data as { agentType?: AgentType };
              if (d.agentType) setCurrentAgent(d.agentType);
              break;
            }
            case "agent_step": {
              const d = event.data as { step: AgentStep };
              addAgentStep(d.step);
              accumulatedSteps.push(d.step);
              if (assistantMsgIdRef.current) {
                updateMessage(assistantMsgIdRef.current, { agentSteps: [...accumulatedSteps] });
              }
              break;
            }
            case "approval_needed": {
              const d = event.data as { request: ApprovalRequest };
              // Update bubble to waiting state
              if (assistantMsgIdRef.current) {
                updateMessage(assistantMsgIdRef.current, {
                  content: "⏳ Waiting for your approval…",
                  isStreaming: false,
                  agentSteps: [...accumulatedSteps],
                });
              }
              setCurrentAgent(null);
              setProcessing(false);
              setPendingApproval(d.request); // stores full context incl. _resumeContext
              break;
            }
            case "paused": break; // no-op, stream will close via "done"
            case "text_delta": {
              const d = event.data as { delta: string; accumulated: string };
              appendStreamingText(d.delta);
              if (assistantMsgIdRef.current) {
                updateMessage(assistantMsgIdRef.current, { content: d.accumulated });
              }
              break;
            }
            case "final_answer": {
              const d = event.data as { answer: string; agentSteps: AgentStep[]; conversationId: string };
              if (assistantMsgIdRef.current) {
                updateMessage(assistantMsgIdRef.current, {
                  content: d.answer, agentSteps: d.agentSteps, isStreaming: false,
                });
              }
              const convId = d.conversationId || opts.conversationId;
              if (convId) {
                addConversation({
                  id: convId,
                  title: opts.message.slice(0, 50) + (opts.message.length > 50 ? "…" : ""),
                  createdAt: Date.now(), updatedAt: Date.now(),
                  messageCount: 2, lastMessage: d.answer.slice(0, 80),
                } as Conversation);
              }
              setPendingApproval(null);
              setProcessing(false);
              setCurrentAgent(null);
              break;
            }
            case "error": {
              const d = event.data as { message: string };
              if (assistantMsgIdRef.current) {
                updateMessage(assistantMsgIdRef.current, { content: `❌ Error: ${d.message}`, isStreaming: false });
              }
              setProcessing(false);
              break;
            }
            case "done":
              setProcessing(false);
              break;
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      console.error("Stream error:", err);
      if (assistantMsgIdRef.current) {
        updateMessage(assistantMsgIdRef.current, { content: "Sorry, something went wrong.", isStreaming: false });
      }
      setProcessing(false);
    }
  }, [sessionId, addMessage, updateMessage, addAgentStep, setCurrentAgent, setProcessing, setPendingApproval, setStreamingText, appendStreamingText, addConversation]);

  // ── Send fresh message ─────────────────────────────────────────────────────
  const sendMessage = useCallback(async (content: string) => {
    if (isProcessing) return;
    let conversationId = activeConversationId;
    if (!conversationId) conversationId = startNewConversation();
    pendingUserMsgRef.current = content;
    pendingConvIdRef.current  = conversationId;
    addMessage({ role: "user", content });
    clearAgentSteps();
    setStreamingText("");
    setProcessing(true);
    const msg = addMessage({ role: "assistant", content: "", isStreaming: true, agentSteps: [] });
    assistantMsgIdRef.current = msg.id;
    await streamRequest({ message: content, conversationId });
  }, [isProcessing, activeConversationId, startNewConversation, addMessage, clearAgentSteps, setStreamingText, setProcessing, streamRequest]);

  // ── Handle approval ────────────────────────────────────────────────────────
  const handleApproval = useCallback(async (requestId: string, decision: ApprovalResponse) => {
    // Grab the full context BEFORE clearing pendingApproval
    const ctx = pendingApprovalContext;
    setPendingApproval(null);

    if (decision === "rejected") {
      if (assistantMsgIdRef.current) {
        updateMessage(assistantMsgIdRef.current, {
          content: "❌ Action rejected. No changes were made.",
          isStreaming: false,
        });
      }
      return;
    }

    // Approved path
    setProcessing(true);
    setCurrentAgent(null);

    if (assistantMsgIdRef.current) {
      updateMessage(assistantMsgIdRef.current, { content: "✅ Approved — executing…", isStreaming: true });
    }

    const originalMessage = pendingUserMsgRef.current;
    const originalConvId  = pendingConvIdRef.current ?? activeConversationId ?? "";

    // Send approval decision + the full context back to the server
    await streamRequest({
      message: originalMessage,
      conversationId: originalConvId,
      approvalResponse: { requestId, decision },
      pendingApprovalContext: ctx, // ← this is what makes resume work correctly
    });
  }, [activeConversationId, pendingApprovalContext, setPendingApproval, setProcessing, setCurrentAgent, updateMessage, streamRequest]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
    setProcessing(false);
    setCurrentAgent(null);
  }, [setProcessing, setCurrentAgent]);

  return { messages, agentSteps, isProcessing, currentAgent, streamingText, pendingApproval, sendMessage, handleApproval, stopGeneration };
}
