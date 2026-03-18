// src/components/chat/ChatWindow.tsx
"use client";

import React, { useRef, useEffect } from "react";
import { Bot, Sparkles, Zap, Search, PenLine, Calculator, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatMessageComponent } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { ApprovalDialog } from "@/components/agents/ApprovalDialog";
import { AgentStatusBadge } from "@/components/agents/AgentStatusBadge";
import type { ChatMessage, AgentType, ApprovalRequest, ApprovalResponse } from "@/types";

interface ChatWindowProps {
  messages: ChatMessage[];
  isProcessing: boolean;
  currentAgent: AgentType | null;
  pendingApproval: ApprovalRequest | null;
  onSend: (message: string) => void;
  onStop: () => void;
  onApproval: (requestId: string, decision: ApprovalResponse) => void;
}

function WelcomeScreen() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
      {/* Logo mark */}
      <div className="relative mb-6">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/20 flex items-center justify-center">
          <Bot className="w-8 h-8 text-indigo-400" />
        </div>
        <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/20 flex items-center justify-center">
          <Sparkles className="w-3 h-3 text-emerald-400" />
        </div>
      </div>

      <h1 className="text-2xl font-display font-bold text-slate-200 mb-2 text-center">
        NEXUS
      </h1>
      <p className="text-sm text-slate-500 mb-8 text-center max-w-sm leading-relaxed">
        Your multi-agent personal assistant — powered by LangGraph, Groq, and four specialized AI agents.
      </p>

      {/* Agent grid */}
      <div className="grid grid-cols-2 gap-3 w-full max-w-lg mb-8">
        {[
          {
            icon: <Search className="w-4 h-4" />,
            name: "Researcher",
            desc: "Web search, facts, news",
            color: "from-cyan-500/10 to-cyan-500/5 border-cyan-500/20 text-cyan-400"
          },
          {
            icon: <PenLine className="w-4 h-4" />,
            name: "Writer",
            desc: "Emails, reports, content",
            color: "from-amber-500/10 to-amber-500/5 border-amber-500/20 text-amber-400"
          },
          {
            icon: <Calculator className="w-4 h-4" />,
            name: "Calculator",
            desc: "Math, conversions, stats",
            color: "from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 text-emerald-400"
          },
          {
            icon: <CalendarDays className="w-4 h-4" />,
            name: "Scheduler",
            desc: "Calendar, events, meetings",
            color: "from-pink-500/10 to-pink-500/5 border-pink-500/20 text-pink-400"
          },
        ].map((agent) => (
          <div
            key={agent.name}
            className={cn(
              "flex items-center gap-3 p-3.5 rounded-xl border bg-gradient-to-br",
              agent.color
            )}
          >
            <span className={cn("flex-shrink-0", agent.color.split(" ")[3])}>
              {agent.icon}
            </span>
            <div>
              <p className={cn("text-xs font-display font-semibold", agent.color.split(" ")[3])}>
                {agent.name}
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">{agent.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Feature pills */}
      <div className="flex flex-wrap justify-center gap-2 max-w-md">
        {[
          "🔀 Smart task routing",
          "👤 Human approval flow",
          "🔴 Live agent trace",
          "⚡ Groq-powered speed",
          "🔄 Stateful conversations",
        ].map((feature) => (
          <span
            key={feature}
            className="text-[11px] text-slate-600 bg-slate-800/40 border border-slate-700/40 px-2.5 py-1 rounded-full"
          >
            {feature}
          </span>
        ))}
      </div>
    </div>
  );
}

function ProcessingIndicator({ currentAgent }: { currentAgent: AgentType }) {
  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/20 flex items-center justify-center flex-shrink-0 relative">
        <Bot className="w-4 h-4 text-indigo-400" />
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-indigo-500 rounded-full animate-pulse" />
      </div>
      <div className="flex items-center gap-2 py-2">
        <AgentStatusBadge agentType={currentAgent} isActive />
        <span className="text-xs text-slate-500 animate-pulse">processing...</span>
      </div>
    </div>
  );
}

export function ChatWindow({
  messages,
  isProcessing,
  currentAgent,
  pendingApproval,
  onSend,
  onStop,
  onApproval,
}: ChatWindowProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isProcessing]);

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div ref={containerRef} className="flex-1 overflow-y-auto">
        {isEmpty ? (
          <WelcomeScreen />
        ) : (
          <div className="px-4 md:px-6 py-6 space-y-6 max-w-4xl mx-auto">
            {messages.map((message) => (
              <ChatMessageComponent key={message.id} message={message} />
            ))}

            {/* Processing indicator */}
            {isProcessing && currentAgent && !messages.some(m => m.isStreaming) && (
              <ProcessingIndicator currentAgent={currentAgent} />
            )}

            {/* Approval dialog */}
            {pendingApproval && (
              <div className="flex gap-3">
                <div className="w-8 flex-shrink-0" />
                <div className="flex-1 max-w-[85%]">
                  <ApprovalDialog
                    request={pendingApproval}
                    onDecision={onApproval}
                  />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className={cn(
        "flex-shrink-0 px-4 md:px-6 pb-4 pt-2",
        "border-t border-white/5",
        "bg-gradient-to-t from-background via-background/95 to-transparent"
      )}>
        <div className="max-w-4xl mx-auto">
          <ChatInput
            onSend={onSend}
            onStop={onStop}
            isProcessing={isProcessing}
          />
        </div>
      </div>
    </div>
  );
}
