"use client";
import React from "react";
import type { ApprovalRequest, ApprovalResponse } from "@/types";
import { AGENTS } from "@/lib/utils";

interface Props { request: ApprovalRequest; onDecision: (id: string, d: ApprovalResponse) => void; }

export function ApprovalDialog({ request, onDecision }: Props) {
  const meta = AGENTS[request.agentType];
  return (
    <div className="animate-fade-up" style={{
      borderRadius: 14, border: "1.5px solid rgba(245,158,11,0.3)",
      background: "rgba(245,158,11,0.04)", overflow: "hidden",
    }}>
      <div style={{ padding: "12px 14px", background: "rgba(245,158,11,0.08)", borderBottom: "1px solid rgba(245,158,11,0.15)", display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 14 }}>⚠</span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#92400E" }}>Approval Required</div>
          <div style={{ fontSize: 11, color: "#B45309" }}>{request.description}</div>
        </div>
      </div>
      <div style={{ padding: "10px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, fontSize: 12 }}>
          <span style={{ color: meta.color, fontWeight: 600 }}>{meta.icon} {meta.label}</span>
          <span style={{ color: "var(--text-tertiary)" }}>wants to call</span>
          <code style={{ fontFamily: "var(--font-mono)", fontSize: 11, padding: "1px 6px", borderRadius: 4, background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--text-primary)" }}>
            {request.action}
          </code>
        </div>
        {request.payload && (
          <pre style={{ fontSize: 11, fontFamily: "var(--font-mono)", background: "var(--bg-subtle)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px", overflow: "auto", maxHeight: 120, margin: "0 0 12px", color: "var(--text-secondary)" }}>
            {JSON.stringify(request.payload, null, 2)}
          </pre>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => onDecision(request.id, "rejected")} style={{
            flex: 1, padding: "8px", borderRadius: 8, border: "1px solid rgba(239,68,68,0.3)",
            background: "rgba(239,68,68,0.06)", color: "#DC2626", fontWeight: 600,
            cursor: "pointer", fontSize: 13, fontFamily: "var(--font-body)", transition: "all 0.12s",
          }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.12)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.06)")}
          >✕ Reject</button>
          <button onClick={() => onDecision(request.id, "approved")} style={{
            flex: 1, padding: "8px", borderRadius: 8, border: "1px solid rgba(16,185,129,0.3)",
            background: "rgba(16,185,129,0.08)", color: "#059669", fontWeight: 600,
            cursor: "pointer", fontSize: 13, fontFamily: "var(--font-body)", transition: "all 0.12s",
          }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(16,185,129,0.15)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(16,185,129,0.08)")}
          >✓ Approve</button>
        </div>
      </div>
    </div>
  );
}
