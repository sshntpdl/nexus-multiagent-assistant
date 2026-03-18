// src/app/page.tsx
"use client";

import React, { useEffect } from "react";
import { cn } from "@/lib/utils";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { AgentPanel } from "@/components/agents/AgentPanel";
import { useChat } from "@/hooks/useChat";
import { useAppStore } from "@/store";

export default function Home() {
  const {
    messages,
    agentSteps,
    isProcessing,
    currentAgent,
    pendingApproval,
    sendMessage,
    handleApproval,
    stopGeneration,
  } = useChat();

  const {
    conversations,
    activeConversationId,
    sidebarOpen,
    agentPanelOpen,
    startNewConversation,
    setActiveConversation,
  } = useAppStore();

  // Initialize with a default conversation
  useEffect(() => {
    if (!activeConversationId && conversations.length === 0) {
      startNewConversation();
    }
  }, []);

  const handleNewConversation = () => {
    startNewConversation();
  };

  const handleSelectConversation = (id: string) => {
    setActiveConversation(id);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Left Sidebar: Conversation History */}
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewConversation={handleNewConversation}
        onSelectConversation={handleSelectConversation}
      />

      {/* Main content area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <Header
          currentAgent={currentAgent}
          isProcessing={isProcessing}
          onNewConversation={handleNewConversation}
        />

        {/* Chat + Agent Panel row */}
        <div className="flex flex-1 min-h-0">
          {/* Chat Window (center) */}
          <div className="flex-1 min-w-0">
            <ChatWindow
              messages={messages}
              isProcessing={isProcessing}
              currentAgent={currentAgent}
              pendingApproval={pendingApproval}
              onSend={sendMessage}
              onStop={stopGeneration}
              onApproval={handleApproval}
            />
          </div>

          {/* Right Panel: Agent Execution Trace */}
          <AgentPanel
            steps={agentSteps}
            currentAgent={currentAgent}
            isProcessing={isProcessing}
          />
        </div>
      </main>
    </div>
  );
}
