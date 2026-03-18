"use client";
import React from "react";
import { useAppStore } from "@/store";
import { AGENTS } from "@/lib/utils";
import type { AgentType } from "@/types";
import { useTheme } from "@/hooks/useTheme";

interface HeaderProps { currentAgent: AgentType | null; isProcessing: boolean; onNew: () => void; }

export function Header({ currentAgent, isProcessing, onNew }: HeaderProps) {
  const { sidebarOpen, setSidebarOpen, agentPanelOpen, setAgentPanelOpen } = useAppStore();
  const { theme, toggle } = useTheme();
  const meta = currentAgent ? AGENTS[currentAgent] : null;

  return (
    <header style={{
      height: 52, display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 16px", borderBottom: "1px solid var(--border)",
      background: "var(--bg-surface)", flexShrink: 0,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {/* Sidebar toggle */}
        <IconBtn onClick={() => setSidebarOpen(!sidebarOpen)} title={sidebarOpen ? "Close sidebar" : "Open sidebar"}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <line x1="9" y1="3" x2="9" y2="21"/>
          </svg>
        </IconBtn>

        {/* Active agent pill */}
        {meta && (
          <div className="animate-fade-in" style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "4px 10px", borderRadius: 99,
            background: meta.pill, border: `1px solid ${meta.border}`,
          }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: meta.color, display: "block",
              animation: "pulse-dot 1.5s ease-in-out infinite" }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: meta.pillText, fontFamily: "var(--font-mono)" }}>
              {meta.icon} {meta.label}
            </span>
          </div>
        )}

        {isProcessing && !currentAgent && (
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <span className="thinking-dot" /><span className="thinking-dot" /><span className="thinking-dot" />
          </div>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        {/* New chat */}
        <IconBtn onClick={onNew} title="New conversation">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </IconBtn>

        {/* Theme toggle */}
        <IconBtn onClick={toggle} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
          {theme === "dark" ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          )}
        </IconBtn>

        {/* Agent panel toggle */}
        <IconBtn onClick={() => setAgentPanelOpen(!agentPanelOpen)} title="Toggle trace panel"
          active={agentPanelOpen}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <line x1="15" y1="3" x2="15" y2="21"/>
          </svg>
        </IconBtn>
      </div>
    </header>
  );
}

function IconBtn({ children, onClick, title, active }: {
  children: React.ReactNode; onClick: () => void; title?: string; active?: boolean;
}) {
  return (
    <button onClick={onClick} title={title} style={{
      width: 32, height: 32, borderRadius: 8, border: "1px solid",
      display: "flex", alignItems: "center", justifyContent: "center",
      cursor: "pointer", transition: "all 0.12s",
      background: active ? "var(--accent-light)" : "transparent",
      borderColor: active ? "var(--accent-mid)" : "var(--border)",
      color: active ? "var(--accent)" : "var(--text-secondary)",
    }}
      onMouseEnter={(e) => {
        if (!active) { e.currentTarget.style.background = "var(--bg-subtle)"; e.currentTarget.style.color = "var(--text-primary)"; }
      }}
      onMouseLeave={(e) => {
        if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--text-secondary)"; }
      }}
    >
      {children}
    </button>
  );
}
