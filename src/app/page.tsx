"use client";
import React, { useEffect } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { AgentPanel } from "@/components/agents/AgentPanel";
import { useChat } from "@/hooks/useChat";
import { useAppStore } from "@/store";

export default function Home() {
  const {
    messages, agentSteps, isProcessing, currentAgent,
    pendingApproval, sendMessage, handleApproval, stopGeneration,
  } = useChat();
  const { activeConversationId, startNewConversation } = useAppStore();

  useEffect(() => {
    if (!activeConversationId) startNewConversation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    /* Root: full viewport, no overflow — everything must fit inside */
    <div style={{
      display: "flex",
      height: "100dvh",
      overflow: "hidden",
      background: "var(--bg-base)",
    }}>
      {/* Left: Sidebar — stretches to full parent height via align-items stretch */}
      <Sidebar />

      {/* Center+Right column — fills remaining width, stacks header + body */}
      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
        minHeight: 0,
        height: "100%",   /* explicit so children can resolve height:100% */
        overflow: "hidden",
      }}>
        {/* Header — fixed height, never shrinks */}
        <Header
          currentAgent={currentAgent}
          isProcessing={isProcessing}
          onNew={() => startNewConversation()}
        />

        {/* Body row — takes all remaining height below the header */}
        <div style={{
          flex: 1,
          display: "flex",
          minHeight: 0,   /* critical: lets flex children shrink below content height */
          overflow: "hidden",
        }}>
          <ChatWindow
            messages={messages}
            isProcessing={isProcessing}
            currentAgent={currentAgent}
            pendingApproval={pendingApproval}
            onSend={sendMessage}
            onStop={stopGeneration}
            onApproval={handleApproval}
          />
          <AgentPanel
            steps={agentSteps}
            currentAgent={currentAgent}
            isProcessing={isProcessing}
          />
        </div>
      </div>
    </div>
  );
}
