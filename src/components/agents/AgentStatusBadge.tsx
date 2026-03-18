// src/components/agents/AgentStatusBadge.tsx
"use client";

import React from "react";
import { cn, AGENT_COLORS, AGENT_ICONS } from "@/lib/utils";
import type { AgentType } from "@/types";

interface AgentStatusBadgeProps {
  agentType: AgentType;
  isActive?: boolean;
  size?: "sm" | "md";
}

export function AgentStatusBadge({ agentType, isActive = false, size = "sm" }: AgentStatusBadgeProps) {
  const colors = AGENT_COLORS[agentType];

  return (
    <span className={cn(
      "inline-flex items-center gap-1 rounded-full font-mono font-medium transition-all",
      size === "sm" ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1",
      colors.badge,
      isActive && "ring-1 ring-inset",
      isActive && colors.border
    )}>
      <span className={size === "sm" ? "text-[10px]" : "text-xs"}>
        {AGENT_ICONS[agentType]}
      </span>
      <span className="capitalize">{agentType}</span>
      {isActive && (
        <span className={cn("w-1.5 h-1.5 rounded-full animate-pulse", colors.text.replace("text-", "bg-"))} />
      )}
    </span>
  );
}
