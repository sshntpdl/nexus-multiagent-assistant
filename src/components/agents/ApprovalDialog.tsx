// src/components/agents/ApprovalDialog.tsx
"use client";

import React from "react";
import { AlertTriangle, Check, X, Calendar, Mail } from "lucide-react";
import { cn, AGENT_COLORS, AGENT_ICONS } from "@/lib/utils";
import type { ApprovalRequest, ApprovalResponse } from "@/types";

interface ApprovalDialogProps {
  request: ApprovalRequest;
  onDecision: (requestId: string, decision: ApprovalResponse) => void;
}

function getActionIcon(action: string) {
  if (action.includes("email")) return <Mail className="w-4 h-4" />;
  if (action.includes("event") || action.includes("calendar")) return <Calendar className="w-4 h-4" />;
  return <AlertTriangle className="w-4 h-4" />;
}

function formatPayload(payload: Record<string, unknown>): React.ReactNode {
  return (
    <div className="space-y-1.5">
      {Object.entries(payload).map(([key, value]) => (
        <div key={key} className="flex gap-2 text-xs">
          <span className="text-slate-500 font-mono min-w-[80px] flex-shrink-0 capitalize">
            {key.replace(/_/g, " ")}:
          </span>
          <span className="text-slate-300 break-words">
            {Array.isArray(value)
              ? value.join(", ")
              : typeof value === "object"
              ? JSON.stringify(value)
              : String(value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ApprovalDialog({ request, onDecision }: ApprovalDialogProps) {
  const colors = AGENT_COLORS[request.agentType];

  return (
    <div className="animate-slide-up">
      <div className={cn(
        "rounded-xl border-2 overflow-hidden",
        "border-amber-500/40 bg-amber-500/5"
      )}>
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 bg-amber-500/10 border-b border-amber-500/20">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400">
            {getActionIcon(request.action)}
          </div>
          <div>
            <p className="text-sm font-display font-semibold text-amber-300">
              Human Approval Required
            </p>
            <p className="text-xs text-amber-500/80">
              {request.description}
            </p>
          </div>
        </div>

        {/* Agent info */}
        <div className="px-4 py-3 border-b border-amber-500/10">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-base">{AGENT_ICONS[request.agentType]}</span>
            <span className={cn("text-xs font-mono font-medium capitalize", colors.text)}>
              {request.agentType} Agent
            </span>
            <span className="text-xs text-slate-500">wants to execute:</span>
            <code className="text-xs font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">
              {request.action}
            </code>
          </div>
        </div>

        {/* Payload details */}
        {request.payload && Object.keys(request.payload).length > 0 && (
          <div className="px-4 py-3 border-b border-amber-500/10">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">
              Action Details
            </p>
            <div className="bg-black/20 rounded-lg p-3">
              {formatPayload(request.payload)}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 px-4 py-3">
          <button
            onClick={() => onDecision(request.id, "rejected")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg",
              "text-sm font-medium font-display",
              "bg-red-500/10 border border-red-500/20 text-red-400",
              "hover:bg-red-500/20 transition-all duration-150",
              "active:scale-[0.98]"
            )}
          >
            <X className="w-4 h-4" />
            Reject
          </button>
          <button
            onClick={() => onDecision(request.id, "approved")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg",
              "text-sm font-medium font-display",
              "bg-emerald-500/20 border border-emerald-500/30 text-emerald-400",
              "hover:bg-emerald-500/30 transition-all duration-150",
              "active:scale-[0.98]"
            )}
          >
            <Check className="w-4 h-4" />
            Approve
          </button>
        </div>
      </div>
    </div>
  );
}
