// src/components/layout/Header.tsx
"use client";

import React from "react";
import { Menu, PanelRight, Plus, Cpu, Activity } from "lucide-react";
import { cn, AGENT_COLORS, AGENT_ICONS } from "@/lib/utils";
import { useAppStore } from "@/store";
import type { AgentType } from "@/types";

interface HeaderProps {
  currentAgent: AgentType | null;
  isProcessing: boolean;
  onNewConversation: () => void;
}

export function Header({ currentAgent, isProcessing, onNewConversation }: HeaderProps) {
  const { sidebarOpen, setSidebarOpen, agentPanelOpen, setAgentPanelOpen } = useAppStore();

  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-white/5 flex-shrink-0">
      {/* Left: sidebar toggle + title */}
      <div className="flex items-center gap-3">
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-slate-800 transition-colors"
            title="Open sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-2">
          <div className={cn(
            "w-6 h-6 rounded-lg flex items-center justify-center transition-all",
            isProcessing ? "bg-indigo-500/20" : "bg-slate-800"
          )}>
            <Cpu className={cn(
              "w-3.5 h-3.5 transition-colors",
              isProcessing ? "text-indigo-400 animate-spin-slow" : "text-slate-600"
            )} />
          </div>
          <span className="text-sm font-display font-semibold text-slate-300">
            NEXUS Assistant
          </span>
        </div>

        {/* Active agent badge */}
        {currentAgent && (
          <div className={cn(
            "flex items-center gap-1.5 px-2.5 py-1 rounded-full",
            "text-[10px] font-mono font-medium",
            "border animate-pulse",
            AGENT_COLORS[currentAgent].badge,
            AGENT_COLORS[currentAgent].border
          )}>
            <span>{AGENT_ICONS[currentAgent]}</span>
            <span className="capitalize">{currentAgent}</span>
            <span className="text-[8px] opacity-70">active</span>
          </div>
        )}
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-1.5">
        {/* Processing activity */}
        {isProcessing && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-indigo-500/5 border border-indigo-500/10">
            <Activity className="w-3 h-3 text-indigo-500 animate-pulse" />
            <span className="text-[10px] text-indigo-500 font-mono">Processing</span>
          </div>
        )}

        {/* New conversation */}
        <button
          onClick={onNewConversation}
          className="p-1.5 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-slate-800 transition-colors"
          title="New conversation"
        >
          <Plus className="w-4 h-4" />
        </button>

        {/* Agent panel toggle */}
        <button
          onClick={() => setAgentPanelOpen(!agentPanelOpen)}
          className={cn(
            "p-1.5 rounded-lg transition-colors",
            agentPanelOpen
              ? "text-indigo-400 bg-indigo-500/10"
              : "text-slate-600 hover:text-slate-400 hover:bg-slate-800"
          )}
          title="Toggle agent trace panel"
        >
          <PanelRight className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
