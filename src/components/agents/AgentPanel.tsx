"use client";
import React, { useRef, useEffect } from "react";
import { AGENTS, formatDuration } from "@/lib/utils";
import type { AgentStep, AgentType } from "@/types";
import { useAppStore } from "@/store";

interface Props { steps: AgentStep[]; currentAgent: AgentType | null; isProcessing: boolean; }

export function AgentPanel({ steps, currentAgent, isProcessing }: Props) {
  const { agentPanelOpen } = useAppStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [steps.length]);

  if (!agentPanelOpen) return null;

  return (
    <aside className="animate-slide-right flex flex-col border-l" style={{
      width: 320, flexShrink: 0, background: "var(--bg-surface)",
      borderColor: "var(--border)", height: "100%",
    }}>
      {/* Header */}
      <div style={{ padding: "14px 16px 12px", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 8, height: 8, borderRadius: "50%",
            background: isProcessing ? "var(--accent)" : "var(--border-strong)",
            transition: "background 0.3s",
            boxShadow: isProcessing ? "0 0 0 3px rgba(37,99,235,0.2)" : "none",
          }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", fontFamily: "var(--font-display)" }}>
            Agent Trace
          </span>
          {steps.length > 0 && (
            <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", padding: "1px 6px", borderRadius: 99, background: "var(--bg-muted)", color: "var(--text-tertiary)" }}>
              {steps.length}
            </span>
          )}
        </div>

        {/* Agent network dots */}
        {(isProcessing || steps.length > 0) && (
          <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
            {(["supervisor","researcher","writer","calculator","scheduler"] as AgentType[]).map((t) => {
              const m = AGENTS[t]; const isActive = currentAgent === t;
              return (
                <div key={t} title={m.label} style={{
                  width: 28, height: 28, borderRadius: 8, border: `1.5px solid`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, cursor: "default", transition: "all 0.2s",
                  background: isActive ? m.bg : "transparent",
                  borderColor: isActive ? m.color : "var(--border)",
                  boxShadow: isActive ? `0 0 0 3px ${m.bg}` : "none",
                  color: isActive ? m.color : "var(--text-tertiary)",
                }}>
                  {m.icon}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Steps */}
      <div style={{ flex: 1, overflowY: "auto", padding: "10px 10px 0" }}>
        {steps.length === 0 ? (
          <EmptyTrace />
        ) : (
          <>
            {steps.map((s, i) => <StepCard key={s.id} step={s} index={i} isLast={i === steps.length - 1} />)}
            <div ref={bottomRef} style={{ height: 16 }} />
          </>
        )}
      </div>
    </aside>
  );
}

function EmptyTrace() {
  return (
    <div style={{ padding: "40px 16px", textAlign: "center" }}>
      <div style={{ width: 40, height: 40, borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px", fontSize: 18, color: "var(--text-tertiary)" }}>◎</div>
      <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>No executions yet</div>
      <div style={{ fontSize: 12, color: "var(--text-tertiary)", lineHeight: 1.6 }}>
        Send a message to see live agent steps, tool calls, and decisions appear here.
      </div>
      <div style={{ marginTop: 20, display: "grid", gap: 6 }}>
        {(["supervisor","researcher","writer","calculator","scheduler"] as AgentType[]).map((t) => {
          const m = AGENTS[t];
          return (
            <div key={t} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", borderRadius: 8, background: m.bg, border: `1px solid ${m.border}` }}>
              <span style={{ fontSize: 12, color: m.color }}>{m.icon}</span>
              <div style={{ textAlign: "left" }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: m.color }}>{m.label}</div>
                <div style={{ fontSize: 10, color: "var(--text-tertiary)" }}>
                  {t === "supervisor" && "Routes & coordinates"}
                  {t === "researcher" && "Search & fact-finding"}
                  {t === "writer" && "Drafting & formatting"}
                  {t === "calculator" && "Math & conversions"}
                  {t === "scheduler" && "Calendar & events"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StepCard({ step, index, isLast }: { step: AgentStep; index: number; isLast: boolean }) {
  const [open, setOpen] = React.useState(step.stepType === "tool_result" || step.stepType === "approval_request");
  const m = AGENTS[step.agentType];
  const hasDetails = !!(step.toolInput || step.toolOutput || step.metadata);

  const stepColors: Record<string, string> = {
    routing: "var(--accent)", thinking: "var(--text-tertiary)",
    tool_call: m.color, tool_result: "var(--success)",
    approval_request: "var(--warning)", approval_response: "var(--success)",
    response: "var(--text-primary)", complete: "var(--success)", error: "var(--danger)",
  };
  const dotColor = stepColors[step.stepType] ?? "var(--text-tertiary)";

  return (
    <div className="animate-fade-up" style={{ animationDelay: `${index * 20}ms`, marginBottom: 6 }}>
      <div style={{
        borderRadius: 10, border: "1px solid",
        background: step.status === "failed" ? "rgba(239,68,68,0.04)"
          : step.stepType === "approval_request" ? "rgba(245,158,11,0.04)"
          : step.stepType === "complete" ? "rgba(16,185,129,0.04)"
          : "var(--bg-surface)",
        borderColor: step.status === "failed" ? "rgba(239,68,68,0.2)"
          : step.stepType === "approval_request" ? "rgba(245,158,11,0.2)"
          : step.stepType === "complete" ? "rgba(16,185,129,0.2)"
          : "var(--border)",
        overflow: "hidden",
      }}>
        {/* Row */}
        <div onClick={() => hasDetails && setOpen(!open)}
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", cursor: hasDetails ? "pointer" : "default" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: dotColor, flexShrink: 0,
            ...(step.status === "running" ? { animation: "pulse-dot 1.2s ease-in-out infinite" } : {}) }} />
          <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", padding: "1px 5px", borderRadius: 4,
            background: m.bg, color: m.color, fontWeight: 500, flexShrink: 0 }}>
            {m.icon} {step.agentType.slice(0, 4)}
          </span>
          <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--text-tertiary)", flexShrink: 0,
            padding: "1px 5px", borderRadius: 4, background: "var(--bg-subtle)" }}>
            {step.stepType.replace("_", " ")}
          </span>
          <span style={{ fontSize: 12, color: "var(--text-secondary)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {step.toolName || step.content.slice(0, 50)}
          </span>
          {step.durationMs !== undefined && (
            <span style={{ fontSize: 10, color: "var(--text-tertiary)", fontFamily: "var(--font-mono)", flexShrink: 0 }}>
              {formatDuration(step.durationMs)}
            </span>
          )}
          {hasDetails && (
            <span style={{ color: "var(--text-tertiary)", fontSize: 10, flexShrink: 0 }}>{open ? "▾" : "▸"}</span>
          )}
        </div>

        {/* Expanded */}
        {open && (
          <div style={{ padding: "0 10px 10px", borderTop: "1px solid var(--border)" }}>
            <p style={{ fontSize: 12, color: "var(--text-secondary)", margin: "8px 0 6px", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
              {step.content}
            </p>
            {step.toolInput && <JsonBlock label="Input" data={step.toolInput} />}
            {step.toolOutput && <JsonBlock label="Output" data={step.toolOutput} />}
          </div>
        )}
      </div>
    </div>
  );
}

function JsonBlock({ label, data }: { label: string; data: unknown }) {
  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-tertiary)", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</div>
      <pre style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-secondary)", background: "var(--bg-subtle)", border: "1px solid var(--border)", borderRadius: 6, padding: "8px", overflow: "auto", maxHeight: 160, margin: 0 }}>
        {typeof data === "string" ? data : JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}
