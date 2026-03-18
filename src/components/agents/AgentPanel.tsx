// src/components/agents/AgentPanel.tsx
"use client";

import React, { useRef, useEffect } from "react";
import { Activity, ChevronRight, Cpu, X } from "lucide-react";
import { cn, AGENT_COLORS, AGENT_ICONS } from "@/lib/utils";
import { AgentStepCard } from "./AgentStepCard";
import { AgentStatusBadge } from "./AgentStatusBadge";
import type { AgentStep, AgentType } from "@/types";
import { useAppStore } from "@/store";

interface AgentPanelProps {
  steps: AgentStep[];
  currentAgent: AgentType | null;
  isProcessing: boolean;
}

const AGENT_ORDER: AgentType[] = ["supervisor", "researcher", "writer", "calculator", "scheduler"];

function AgentOrb({ type, isActive }: { type: AgentType; isActive: boolean }) {
  const colors = AGENT_COLORS[type];

  return (
    <div className={cn(
      "relative flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all duration-300",
      isActive ? `${colors.bg} ${colors.border} border` : "opacity-40"
    )}>
      {isActive && (
        <div className={cn(
          "absolute inset-0 rounded-xl",
          `${colors.border} border animate-pulse`
        )} />
      )}
      <span className="text-xl leading-none relative z-10">
        {AGENT_ICONS[type]}
      </span>
      <span className={cn(
        "text-[9px] font-mono uppercase tracking-widest relative z-10",
        isActive ? colors.text : "text-slate-600"
      )}>
        {type.slice(0, 4)}
      </span>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-12 text-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-800/60 flex items-center justify-center mb-4">
        <Activity className="w-6 h-6 text-slate-600" />
      </div>
      <p className="text-sm font-display text-slate-500 mb-1">Agent Execution Trace</p>
      <p className="text-xs text-slate-600 leading-relaxed">
        Send a message to see how agents collaborate to answer your request in real-time.
      </p>

      <div className="mt-8 w-full space-y-2">
        {AGENT_ORDER.map((type) => {
          const colors = AGENT_COLORS[type];
          return (
            <div key={type} className={cn(
              "flex items-center gap-3 p-2.5 rounded-lg border",
              colors.bg, colors.border
            )}>
              <span className="text-base">{AGENT_ICONS[type]}</span>
              <div className="flex-1 min-w-0">
                <p className={cn("text-xs font-medium capitalize", colors.text)}>
                  {type}
                </p>
                <p className="text-[10px] text-slate-600 truncate">
                  {type === "supervisor" && "Routes & coordinates"}
                  {type === "researcher" && "Web search & facts"}
                  {type === "writer" && "Drafts & documents"}
                  {type === "calculator" && "Math & analysis"}
                  {type === "scheduler" && "Calendar & events"}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AgentPanel({ steps, currentAgent, isProcessing }: AgentPanelProps) {
  const { agentPanelOpen, setAgentPanelOpen } = useAppStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest step
  useEffect(() => {
    if (steps.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [steps.length]);

  const stepsByAgent = steps.reduce<Partial<Record<AgentType, AgentStep[]>>>((acc, step) => {
    if (!acc[step.agentType]) acc[step.agentType] = [];
    acc[step.agentType]!.push(step);
    return acc;
  }, {});

  return (
    <aside className={cn(
      "flex flex-col h-full border-l border-white/5 transition-all duration-300",
      agentPanelOpen ? "w-80 xl:w-96" : "w-0 overflow-hidden"
    )}>
      <div className="flex flex-col h-full min-w-[320px]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-6 h-6 rounded-lg flex items-center justify-center",
              isProcessing ? "bg-indigo-500/20" : "bg-slate-800"
            )}>
              <Cpu className={cn("w-3.5 h-3.5", isProcessing ? "text-indigo-400 animate-pulse" : "text-slate-500")} />
            </div>
            <span className="text-sm font-display font-semibold text-slate-300">
              Agent Trace
            </span>
            {steps.length > 0 && (
              <span className="text-[10px] font-mono text-slate-600 bg-slate-800 px-1.5 py-0.5 rounded-full">
                {steps.length}
              </span>
            )}
          </div>
          <button
            onClick={() => setAgentPanelOpen(false)}
            className="p-1 rounded hover:bg-slate-800 text-slate-600 hover:text-slate-400 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Agent orbs - active state visualization */}
        {(isProcessing || steps.length > 0) && (
          <div className="px-4 py-3 border-b border-white/5 flex-shrink-0">
            <p className="text-[10px] font-mono text-slate-600 uppercase tracking-wider mb-2">
              Agent Network
            </p>
            <div className="flex gap-1.5">
              {AGENT_ORDER.map((type) => (
                <AgentOrb key={type} type={type} isActive={currentAgent === type} />
              ))}
            </div>

            {/* Flow indicator */}
            {currentAgent && (
              <div className="mt-2 flex items-center gap-1.5">
                <div className={cn("w-2 h-2 rounded-full animate-pulse", AGENT_COLORS["supervisor"].text.replace("text-", "bg-"))} />
                <ChevronRight className="w-3 h-3 text-slate-600" />
                <div className={cn(
                  "flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono",
                  AGENT_COLORS[currentAgent].badge
                )}>
                  <span>{AGENT_ICONS[currentAgent]}</span>
                  <span className="capitalize">{currentAgent}</span>
                  <span className="text-[8px]">running...</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Steps list */}
        <div className="flex-1 overflow-y-auto">
          {steps.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="p-3 space-y-1.5">
              {steps.map((step, index) => (
                <AgentStepCard
                  key={step.id}
                  step={step}
                  index={index}
                  isLatest={index === steps.length - 1}
                />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Footer stats */}
        {steps.length > 0 && (
          <div className="px-4 py-3 border-t border-white/5 flex-shrink-0">
            <div className="grid grid-cols-3 gap-2">
              {(Object.entries(stepsByAgent) as [AgentType, AgentStep[]][]).slice(0, 3).map(([type, agentSteps]) => {
                const colors = AGENT_COLORS[type];
                return (
                  <div key={type} className={cn("p-2 rounded-lg", colors.bg)}>
                    <p className="text-[9px] font-mono text-slate-600 uppercase mb-0.5">{type.slice(0, 5)}</p>
                    <p className={cn("text-sm font-display font-bold", colors.text)}>
                      {agentSteps.length}
                    </p>
                    <p className="text-[9px] text-slate-600">steps</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
