import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AgentType } from "@/types";

export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

export function formatTimestamp(ts: number): string {
  const d = new Date(ts), now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function truncate(s: string, n: number) {
  return s.length <= n ? s : s.slice(0, n - 1) + "…";
}

export function generateSessionId() {
  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export type AgentMeta = {
  label: string; icon: string;
  color: string; bg: string; border: string;
  pill: string; pillText: string;
};

export const AGENTS: Record<AgentType, AgentMeta> = {
  supervisor: {
    label: "Supervisor", icon: "✦",
    color: "#7C3AED", bg: "rgba(124,58,237,0.08)", border: "rgba(124,58,237,0.2)",
    pill: "rgba(124,58,237,0.12)", pillText: "#7C3AED",
  },
  researcher: {
    label: "Researcher", icon: "◎",
    color: "#0891B2", bg: "rgba(8,145,178,0.08)", border: "rgba(8,145,178,0.2)",
    pill: "rgba(8,145,178,0.12)", pillText: "#0891B2",
  },
  writer: {
    label: "Writer", icon: "◈",
    color: "#D97706", bg: "rgba(217,119,6,0.08)", border: "rgba(217,119,6,0.2)",
    pill: "rgba(217,119,6,0.12)", pillText: "#D97706",
  },
  calculator: {
    label: "Calculator", icon: "◆",
    color: "#059669", bg: "rgba(5,150,105,0.08)", border: "rgba(5,150,105,0.2)",
    pill: "rgba(5,150,105,0.12)", pillText: "#059669",
  },
  scheduler: {
    label: "Scheduler", icon: "◉",
    color: "#DB2777", bg: "rgba(219,39,119,0.08)", border: "rgba(219,39,119,0.2)",
    pill: "rgba(219,39,119,0.12)", pillText: "#DB2777",
  },
};
