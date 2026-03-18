// src/hooks/useChat.ts
"use client";

import { useCallback, useRef } from "react";
import { useAppStore } from "@/store";
import type {
  StreamEvent,
  AgentStep,
  AgentType,
  ApprovalRequest,
  ApprovalResponse,
  Conversation,
} from "@/types";

export function useChat() {
  const {
    messages,
    agentSteps,
    isProcessing,
    currentAgent,
    streamingText,
    pendingApproval,
    sessionId,
    activeConversationId,
    addMessage,
    updateMessage,
    addAgentStep,
    clearAgentSteps,
    setCurrentAgent,
    setProcessing,
    setPendingApproval,
    setStreamingText,
    appendStreamingText,
    addConversation,
    startNewConversation,
  } = useAppStore();

  const abortControllerRef = useRef<AbortController | null>(null);
  const assistantMessageIdRef = useRef<string | null>(null);

  const sendMessage = useCallback(
    async (
      content: string,
      approvalResponse?: { requestId: string; decision: ApprovalResponse }
    ) => {
      if (isProcessing && !approvalResponse) return;

      abortControllerRef.current?.abort();
      abortControllerRef.current = new AbortController();

      let conversationId = activeConversationId;
      if (!conversationId) {
        conversationId = startNewConversation();
      }

      if (!approvalResponse) {
        addMessage({ role: "user", content });
        clearAgentSteps();
        setStreamingText("");
      }

      setProcessing(true);

      const assistantMsg = addMessage({
        role: "assistant",
        content: "",
        isStreaming: true,
        agentSteps: [],
      });
      assistantMessageIdRef.current = assistantMsg.id;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: content,
            conversationId,
            sessionId,
            approvalResponse,
          }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        if (!response.body) throw new Error("No response body");

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        const accumulatedSteps: AgentStep[] = [];
        let accumulatedText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const event: StreamEvent = JSON.parse(line.slice(6));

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
                  if (assistantMessageIdRef.current) {
                    updateMessage(assistantMessageIdRef.current, {
                      agentSteps: [...accumulatedSteps],
                    });
                  }
                  break;
                }

                case "approval_needed": {
                  const d = event.data as { request: ApprovalRequest };
                  setPendingApproval(d.request);
                  break;
                }

                case "text_delta": {
                  const d = event.data as {
                    delta: string;
                    accumulated: string;
                  };
                  accumulatedText = d.accumulated;
                  appendStreamingText(d.delta);
                  if (assistantMessageIdRef.current) {
                    updateMessage(assistantMessageIdRef.current, {
                      content: accumulatedText,
                    });
                  }
                  break;
                }

                case "final_answer": {
                  const d = event.data as {
                    answer: string;
                    agentSteps: AgentStep[];
                    conversationId: string;
                  };

                  if (assistantMessageIdRef.current) {
                    updateMessage(assistantMessageIdRef.current, {
                      content: d.answer,
                      agentSteps: d.agentSteps,
                      isStreaming: false,
                    });
                  }

                  const convId = d.conversationId || conversationId;
                  if (convId) {
                    const newConv: Conversation = {
                      id: convId,
                      title:
                        content.slice(0, 50) +
                        (content.length > 50 ? "..." : ""),
                      createdAt: Date.now(),
                      updatedAt: Date.now(),
                      messageCount: 2,
                      lastMessage: d.answer.slice(0, 80),
                    };
                    addConversation(newConv);
                  }

                  setProcessing(false);
                  setCurrentAgent(null);
                  setPendingApproval(null);
                  break;
                }

                case "error": {
                  const d = event.data as { message: string };
                  if (assistantMessageIdRef.current) {
                    updateMessage(assistantMessageIdRef.current, {
                      content: `❌ Error: ${d.message}`,
                      isStreaming: false,
                    });
                  }
                  setProcessing(false);
                  break;
                }

                case "done": {
                  setProcessing(false);
                  break;
                }
              }
            } catch {
              // skip malformed SSE lines
            }
          }
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        console.error("Chat error:", error);
        if (assistantMessageIdRef.current) {
          updateMessage(assistantMessageIdRef.current, {
            content: "Sorry, an error occurred. Please try again.",
            isStreaming: false,
          });
        }
        setProcessing(false);
      }
    },
    [
      isProcessing,
      activeConversationId,
      sessionId,
      addMessage,
      updateMessage,
      clearAgentSteps,
      addAgentStep,
      setCurrentAgent,
      setProcessing,
      setPendingApproval,
      setStreamingText,
      appendStreamingText,
      startNewConversation,
      addConversation,
    ]
  );

  const handleApproval = useCallback(
    async (requestId: string, decision: ApprovalResponse) => {
      setPendingApproval(null);
      await sendMessage("", { requestId, decision });
    },
    [sendMessage, setPendingApproval]
  );

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    setProcessing(false);
  }, [setProcessing]);

  return {
    messages,
    agentSteps,
    isProcessing,
    currentAgent,
    streamingText,
    pendingApproval,
    sendMessage,
    handleApproval,
    stopGeneration,
  };
}
