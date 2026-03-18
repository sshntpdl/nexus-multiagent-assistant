// src/components/agents/AgentStepCard.tsx
"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, Clock, Wrench, CheckCircle2, XCircle, Loader2, AlertTriangle, ArrowRight, MessageSquare, Zap } from "lucide-react";
import { cn, AGENT_COLORS, AGENT_ICONS, formatDuration } from "@/lib/utils";
import type { AgentStep } from "@/types";

interface AgentStepCardProps {
  step: AgentStep;
  index: number;
  isLatest?: boolean;
}

function StepIcon({ stepType, status }: { stepType: AgentStep["stepType"]; status: AgentStep["status"] }) {
  if (status === "running") return <Loader2 className="w-3.5 h-3.5 animate-spin text-yellow-400" />;
  if (status === "failed") return <XCircle className="w-3.5 h-3.5 text-red-400" />;

  switch (stepType) {
    case "routing": return <ArrowRight className="w-3.5 h-3.5" />;
    case "thinking": return <Zap className="w-3.5 h-3.5" />;
    case "tool_call": return <Wrench className="w-3.5 h-3.5" />;
    case "tool_result": return <CheckCircle2 className="w-3.5 h-3.5" />;
    case "approval_request": return <AlertTriangle className="w-3.5 h-3.5" />;
    case "approval_response": return <CheckCircle2 className="w-3.5 h-3.5" />;
    case "response": return <MessageSquare className="w-3.5 h-3.5" />;
    case "complete": return <CheckCircle2 className="w-3.5 h-3.5" />;
    case "error": return <XCircle className="w-3.5 h-3.5" />;
    default: return <Zap className="w-3.5 h-3.5" />;
  }
}

function StepTypeLabel({ stepType }: { stepType: AgentStep["stepType"] }) {
  const labels: Record<AgentStep["stepType"], string> = {
    routing: "Routing",
    thinking: "Thinking",
    tool_call: "Tool Call",
    tool_result: "Tool Result",
    approval_request: "Approval",
    approval_response: "Decision",
    response: "Response",
    complete: "Complete",
    error: "Error",
  };
  return <span>{labels[stepType] || stepType}</span>;
}

export function AgentStepCard({ step, index, isLatest = false }: AgentStepCardProps) {
  const [expanded, setExpanded] = useState(
    step.stepType === "tool_result" || step.stepType === "approval_request"
  );
  const colors = AGENT_COLORS[step.agentType];
  const hasDetails = step.toolInput || step.toolOutput || step.metadata;
  const isRunning = step.status === "running";

  return (
    <div
      className={cn(
        "step-slide-in group relative",
        "rounded-lg border transition-all duration-200",
        isLatest && "ring-1 ring-inset",
        step.status === "failed"
          ? "border-red-500/20 bg-red-500/5"
          : step.stepType === "approval_request"
          ? "border-amber-500/30 bg-amber-500/5"
          : step.stepType === "complete"
          ? "border-emerald-500/20 bg-emerald-500/5"
          : `${colors.border} ${colors.bg}`,
        isLatest && step.status === "running" && colors.border
      )}
      style={{ animationDelay: `${index * 30}ms` }}
    >
      {/* Step header */}
      <div
        className={cn(
          "flex items-center gap-2 px-3 py-2",
          hasDetails && "cursor-pointer select-none"
        )}
        onClick={() => hasDetails && setExpanded(!expanded)}
      >
        {/* Agent icon */}
        <span className="text-sm leading-none select-none" title={step.agentType}>
          {AGENT_ICONS[step.agentType]}
        </span>

        {/* Step type icon */}
        <span className={cn("flex-shrink-0", colors.text)}>
          <StepIcon stepType={step.stepType} status={step.status} />
        </span>

        {/* Step type badge */}
        <span className={cn(
          "text-[10px] font-mono font-medium uppercase tracking-widest px-1.5 py-0.5 rounded",
          step.status === "failed"
            ? "bg-red-500/20 text-red-300"
            : step.stepType === "approval_request"
            ? "bg-amber-500/20 text-amber-300"
            : step.stepType === "complete"
            ? "bg-emerald-500/20 text-emerald-300"
            : colors.badge
        )}>
          <StepTypeLabel stepType={step.stepType} />
        </span>

        {/* Step content preview */}
        <span className="flex-1 text-xs text-slate-400 truncate leading-tight">
          {step.toolName && (
            <code className="text-[11px] font-mono text-slate-300 mr-1">{step.toolName}</code>
          )}
          {!step.toolName && step.content.slice(0, 60)}
          {!step.toolName && step.content.length > 60 && "..."}
        </span>

        {/* Duration */}
        {step.durationMs !== undefined && (
          <span className="flex items-center gap-1 text-[10px] text-slate-600 flex-shrink-0">
            <Clock className="w-2.5 h-2.5" />
            {formatDuration(step.durationMs)}
          </span>
        )}

        {/* Expand indicator */}
        {hasDetails && (
          <span className="text-slate-600 flex-shrink-0">
            {expanded
              ? <ChevronDown className="w-3 h-3" />
              : <ChevronRight className="w-3 h-3" />}
          </span>
        )}

        {/* Running indicator */}
        {isRunning && (
          <span className="flex-shrink-0">
            <span className="flex gap-0.5">
              {[0, 1, 2].map(i => (
                <span
                  key={i}
                  className={cn("w-1 h-1 rounded-full", colors.text.replace("text-", "bg-"))}
                  style={{
                    animation: "bounce 1.2s ease-in-out infinite",
                    animationDelay: `${i * 0.15}s`,
                    backgroundColor: "currentColor"
                  }}
                />
              ))}
            </span>
          </span>
        )}
      </div>

      {/* Step full content */}
      {expanded && (
        <div className="px-3 pb-3 space-y-2 border-t border-white/5 pt-2">
          {/* Main content */}
          <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
            {step.content}
          </p>

          {/* Tool input */}
          {step.toolInput && (
            <div>
              <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Input</p>
              <pre className="text-[10px] font-mono text-slate-400 bg-black/20 rounded p-2 overflow-x-auto max-h-32">
                {JSON.stringify(step.toolInput, null, 2)}
              </pre>
            </div>
          )}

          {/* Tool output */}
          {step.toolOutput && (
            <div>
              <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Output</p>
              <pre className="text-[10px] font-mono text-slate-400 bg-black/20 rounded p-2 overflow-x-auto max-h-48">
                {typeof step.toolOutput === "string"
                  ? step.toolOutput
                  : JSON.stringify(step.toolOutput, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Not expanded - show full content inline for short text */}
      {!expanded && !hasDetails && step.content.length > 60 && (
        <div className="px-3 pb-2 border-t border-white/5 pt-1.5">
          <p className="text-xs text-slate-400 leading-relaxed">{step.content}</p>
        </div>
      )}
    </div>
  );
}
