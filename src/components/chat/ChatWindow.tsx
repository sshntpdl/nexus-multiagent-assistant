"use client";
import React, { useRef, useEffect } from "react";
import { ChatMessageComponent } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { AGENTS } from "@/lib/utils";
import type { ChatMessage, AgentType, ApprovalRequest, ApprovalResponse } from "@/types";

interface Props {
  messages: ChatMessage[];
  isProcessing: boolean;
  currentAgent: AgentType | null;
  pendingApproval: ApprovalRequest | null;
  onSend: (m: string) => void;
  onStop: () => void;
  onApproval: (id: string, d: ApprovalResponse) => void;
}

export function ChatWindow({ messages, isProcessing, currentAgent, pendingApproval, onSend, onStop, onApproval }: Props) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, pendingApproval]);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0, background: "var(--bg-base)" }}>
      {/* Approval banner — pinned above messages, always visible */}
      {pendingApproval && (
        <ApprovalBanner request={pendingApproval} onDecision={onApproval} />
      )}

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "24px 0 8px" }}>
        {messages.length === 0 ? (
          <WelcomeScreen onSuggestion={onSend} />
        ) : (
          <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 20px", display: "flex", flexDirection: "column", gap: 16 }}>
            {messages.map((m) => <ChatMessageComponent key={m.id} message={m} />)}

            {/* Thinking dots */}
            {isProcessing && currentAgent && !messages.some((m) => m.isStreaming) && (
              <div className="animate-fade-in" style={{ display: "flex", gap: 10 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 10, flexShrink: 0,
                  background: AGENTS[currentAgent].bg, border: `1.5px solid ${AGENTS[currentAgent].border}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: AGENTS[currentAgent].color, fontSize: 14,
                }}>
                  {AGENTS[currentAgent].icon}
                </div>
                <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                  <span className="thinking-dot" /><span className="thinking-dot" /><span className="thinking-dot" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div style={{ flexShrink: 0, borderTop: "1px solid var(--border)", background: "var(--bg-base)", paddingTop: 12 }}>
        <div style={{ maxWidth: 780, margin: "0 auto" }}>
          <ChatInput onSend={onSend} onStop={onStop} isProcessing={isProcessing} isAwaitingApproval={!!pendingApproval} />
        </div>
      </div>
    </div>
  );
}

// ── Approval Banner ─────────────────────────────────────────────────────────

function ApprovalBanner({ request, onDecision }: { request: ApprovalRequest; onDecision: (id: string, d: ApprovalResponse) => void }) {
  const meta   = AGENTS[request.agentType];
  const fields = request.payload ? Object.entries(request.payload).filter(([k]) => !k.startsWith("_")) : [];

  return (
    <div className="animate-fade-up" style={{
      flexShrink: 0, borderBottom: "1px solid var(--border)",
      background: "var(--bg-surface)",
    }}>
      {/* Header row */}
      <div style={{
        display: "flex", alignItems: "center", gap: 12, padding: "12px 20px",
        borderBottom: fields.length > 0 ? "1px solid var(--border)" : "none",
      }}>
        {/* Icon */}
        <div style={{
          width: 36, height: 36, borderRadius: 10, flexShrink: 0,
          background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.25)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>

        {/* Text */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", marginBottom: 2 }}>
            Action requires your approval
          </div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
            <span style={{ fontWeight: 600, color: meta.color }}>{meta.icon} {meta.label}</span>
            <span style={{ color: "var(--text-tertiary)" }}>wants to run</span>
            <code style={{
              fontFamily: "var(--font-mono)", fontSize: 11,
              padding: "1px 7px", borderRadius: 5,
              background: "var(--bg-muted)", border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}>{request.action}</code>
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <button
            onClick={() => onDecision(request.id, "rejected")}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "8px 18px", borderRadius: 8, cursor: "pointer",
              border: "1px solid var(--border)",
              background: "var(--bg-subtle)",
              color: "var(--text-secondary)",
              fontWeight: 500, fontSize: 13,
              fontFamily: "var(--font-body)", transition: "all 0.12s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#DC2626"; e.currentTarget.style.color = "#DC2626"; e.currentTarget.style.background = "rgba(220,38,38,0.05)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--text-secondary)"; e.currentTarget.style.background = "var(--bg-subtle)"; }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            Reject
          </button>
          <button
            onClick={() => onDecision(request.id, "approved")}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "8px 18px", borderRadius: 8, cursor: "pointer",
              border: "1px solid var(--accent)",
              background: "var(--accent)",
              color: "#fff",
              fontWeight: 600, fontSize: 13,
              fontFamily: "var(--font-body)", transition: "all 0.12s",
              boxShadow: "0 1px 3px rgba(37,99,235,0.3)",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.88")}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            Approve
          </button>
        </div>
      </div>

      {/* Payload fields */}
      {fields.length > 0 && (
        <div style={{ padding: "10px 20px 12px", display: "flex", flexWrap: "wrap", gap: "6px 20px" }}>
          {fields.map(([key, value]) => {
            const display = Array.isArray(value) ? (value as string[]).join(", ")
              : typeof value === "object" && value !== null ? JSON.stringify(value)
              : String(value ?? "");
            return (
              <div key={key} style={{ display: "flex", gap: 6, alignItems: "baseline" }}>
                <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-tertiary)", textTransform: "capitalize", minWidth: 56 }}>
                  {key.replace(/_/g, " ")}
                </span>
                <span style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 500 }}>
                  {display}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Welcome Screen ────────────────────────────────────────────────────────────
function WelcomeScreen({ onSuggestion }: { onSuggestion: (m: string) => void }) {
  const agents = [
    { key: "researcher" as const, cap: "Search web, Wikipedia, news" },
    { key: "writer"     as const, cap: "Emails, reports, summaries" },
    { key: "calculator" as const, cap: "Math, unit conversion, stats" },
    { key: "scheduler"  as const, cap: "Calendar, events, meetings" },
  ];
  const examples = [
    "What are the biggest AI breakthroughs of 2025?",
    "Draft an email to reschedule Monday's meeting",
    "Calculate ROI on a $50k investment at 8% for 15 years",
    "Schedule a 45-min design review for this Friday at 3pm",
  ];
  return (
    <div className="animate-fade-up" style={{ maxWidth: 680, margin: "0 auto", padding: "40px 24px" }}>
      <div style={{ marginBottom: 40, textAlign: "center" }}>
        <div style={{ display: "inline-flex", width: 56, height: 56, borderRadius: 16, background: "var(--accent)", alignItems: "center", justifyContent: "center", marginBottom: 16, boxShadow: "0 8px 24px rgba(37,99,235,0.25)" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 24, color: "#fff" }}>N</span>
        </div>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--text-primary)", margin: "0 0 8px", letterSpacing: "-0.03em" }}>Meet NEXUS</h1>
        <p style={{ fontSize: 15, color: "var(--text-secondary)", margin: 0, lineHeight: 1.6 }}>
          A multi-agent assistant that routes your tasks to specialized AI experts.
        </p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 32 }}>
        {agents.map(({ key, cap }) => {
          const m = AGENTS[key];
          return (
            <div key={key} style={{ padding: "14px 16px", borderRadius: 12, background: "var(--bg-surface)", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 9, background: m.bg, border: `1px solid ${m.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: m.color, fontSize: 15, flexShrink: 0 }}>{m.icon}</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", marginBottom: 2 }}>{m.label}</div>
                <div style={{ fontSize: 11, color: "var(--text-tertiary)" }}>{cap}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div>
        <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>Try asking</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {examples.map((ex) => (
            <button key={ex} onClick={() => onSuggestion(ex)} style={{
              textAlign: "left", padding: "10px 14px", borderRadius: 10,
              background: "var(--bg-surface)", border: "1px solid var(--border)",
              color: "var(--text-secondary)", cursor: "pointer", fontSize: 13,
              fontFamily: "var(--font-body)", transition: "all 0.12s",
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
            }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--text-primary)"; e.currentTarget.style.background = "var(--accent-light)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--text-secondary)"; e.currentTarget.style.background = "var(--bg-surface)"; }}
            >
              <span>{ex}</span>
              <span style={{ fontSize: 14, flexShrink: 0, color: "var(--text-tertiary)" }}>→</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
