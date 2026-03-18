"use client";
import React, { useRef, useEffect, useState, useCallback } from "react";

interface Props {
  onSend: (m: string) => void;
  onStop: () => void;
  isProcessing: boolean;
  isAwaitingApproval?: boolean;
}

const SUGGESTIONS = [
  "What are the latest AI breakthroughs in 2025?",
  "Draft a professional email postponing a deadline",
  "Calculate compound interest: $10k at 7% for 20 years",
  "Schedule a 1-hour team sync for next Monday at 2pm",
];

export function ChatInput({ onSend, onStop, isProcessing, isAwaitingApproval = false }: Props) {
  const [val, setVal] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);

  // Locked when processing OR when waiting for an approval decision
  const isLocked = isProcessing || isAwaitingApproval;

  useEffect(() => {
    if (!ref.current) return;
    ref.current.style.height = "auto";
    ref.current.style.height = `${Math.min(ref.current.scrollHeight, 160)}px`;
  }, [val]);

  const send = useCallback(() => {
    const t = val.trim();
    if (!t || isLocked) return;
    onSend(t);
    setVal("");
    if (ref.current) ref.current.style.height = "auto";
  }, [val, isLocked, onSend]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  // Placeholder text changes based on state
  const placeholder = isAwaitingApproval
    ? "Approve or reject the action above before continuing…"
    : isProcessing
    ? "Agents working…"
    : "Ask anything — search, write, calculate, schedule…";

  return (
    <div style={{ padding: "0 16px 16px" }}>
      {/* Suggestion chips — only when idle and empty */}
      {!isLocked && !val && (
        <div className="animate-fade-in" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {SUGGESTIONS.slice(0, 3).map((s) => (
            <button key={s} onClick={() => { setVal(s); ref.current?.focus(); }} style={{
              fontSize: 11, padding: "5px 10px", borderRadius: 99,
              background: "var(--bg-subtle)", border: "1px solid var(--border)",
              color: "var(--text-secondary)", cursor: "pointer",
              maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              fontFamily: "var(--font-body)", transition: "all 0.12s",
            }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--accent)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--text-secondary)"; }}
            >{s}</button>
          ))}
        </div>
      )}

      {/* Input box */}
      <div style={{
        borderRadius: 14,
        border: `1.5px solid ${isAwaitingApproval
          ? "rgba(245,158,11,0.4)"
          : focused ? "var(--accent)" : "var(--border)"}`,
        background: isAwaitingApproval ? "rgba(245,158,11,0.03)" : "var(--bg-elevated)",
        boxShadow: isAwaitingApproval
          ? "0 0 0 3px rgba(245,158,11,0.08)"
          : focused ? "0 0 0 3px var(--accent-light)" : "var(--shadow-sm)",
        display: "flex", alignItems: "flex-end",
        transition: "border-color 0.15s, box-shadow 0.15s",
        overflow: "hidden",
        opacity: isAwaitingApproval ? 0.7 : 1,
      }}>
        <textarea
          ref={ref}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={onKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          disabled={isLocked}
          placeholder={placeholder}
          rows={1}
          style={{
            flex: 1, background: "none", border: "none", outline: "none",
            resize: "none", padding: "13px 14px", fontSize: 14,
            fontFamily: "var(--font-body)", color: "var(--text-primary)",
            lineHeight: 1.6, minHeight: 48, maxHeight: 160,
            cursor: isLocked ? "not-allowed" : "text",
          }}
        />
        <div style={{ padding: "10px 10px 10px 0", display: "flex", alignItems: "flex-end" }}>
          {isProcessing && !isAwaitingApproval ? (
            <button onClick={onStop} style={{
              width: 34, height: 34, borderRadius: 9,
              border: "1.5px solid rgba(239,68,68,0.3)",
              background: "rgba(239,68,68,0.08)", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#DC2626", transition: "all 0.12s",
            }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.15)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.08)")}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <rect x="4" y="4" width="16" height="16" rx="2"/>
              </svg>
            </button>
          ) : (
            <button onClick={send} disabled={!val.trim() || isLocked} style={{
              width: 34, height: 34, borderRadius: 9,
              background: val.trim() && !isLocked ? "var(--accent)" : "var(--bg-muted)",
              border: "none",
              cursor: val.trim() && !isLocked ? "pointer" : "not-allowed",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: val.trim() && !isLocked ? "#fff" : "var(--text-tertiary)",
              transition: "all 0.15s",
              boxShadow: val.trim() && !isLocked ? "var(--shadow-md)" : "none",
            }}
              onMouseEnter={(e) => { if (val.trim() && !isLocked) e.currentTarget.style.background = "var(--accent-dark)"; }}
              onMouseLeave={(e) => { if (val.trim() && !isLocked) e.currentTarget.style.background = "var(--accent)"; }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          )}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, padding: "0 2px" }}>
        {isAwaitingApproval ? (
          <span style={{ fontSize: 10, color: "#B45309", fontWeight: 500 }}>
            ⚠ Approve or reject the action above to continue
          </span>
        ) : (
          <span style={{ fontSize: 10, color: "var(--text-tertiary)" }}>
            <kbd style={{ padding: "1px 4px", borderRadius: 4, background: "var(--bg-subtle)", border: "1px solid var(--border)", fontSize: 9 }}>↵</kbd> send &nbsp;
            <kbd style={{ padding: "1px 4px", borderRadius: 4, background: "var(--bg-subtle)", border: "1px solid var(--border)", fontSize: 9 }}>⇧↵</kbd> newline
          </span>
        )}
        <span style={{ fontSize: 10, color: "var(--text-tertiary)", fontFamily: "var(--font-mono)" }}>
          LangGraph · Groq LPU
        </span>
      </div>
    </div>
  );
}
