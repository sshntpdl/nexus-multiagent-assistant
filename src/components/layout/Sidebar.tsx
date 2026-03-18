"use client";
import React, { useRef, useEffect } from "react";
import Link from "next/link";
import { useAppStore } from "@/store";
import { formatTimestamp, truncate } from "@/lib/utils";
import type { Conversation } from "@/types";

export function Sidebar() {
  const {
    sidebarOpen, conversations, activeConversationId, messages,
    searchQuery, setSearchQuery, startNewConversation, setActiveConversation,
    filteredConversations,
  } = useAppStore();
  const searchRef = useRef<HTMLInputElement>(null);
  const filtered  = filteredConversations();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  if (!sidebarOpen) return null;

  // Merge in-memory conversations with store (so current session always appears)
  const allConversations = filtered;

  return (
    <aside className="animate-slide-left flex flex-col border-r" style={{
      width: 260, flexShrink: 0, background: "var(--bg-surface)",
      borderColor: "var(--border)", height: "100%",
    }}>
      {/* Logo */}
      <div style={{ padding: "16px 16px 12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "#fff", fontSize: 13, fontWeight: 800, fontFamily: "var(--font-display)" }}>N</span>
          </div>
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--text-primary)", letterSpacing: "-0.02em" }}>NEXUS</div>
            <div style={{ fontSize: 9, color: "var(--text-tertiary)", fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}>MULTI-AGENT AI</div>
          </div>
        </div>
        <Link href="/about" style={{ fontSize: 10, color: "var(--text-tertiary)", textDecoration: "none", padding: "3px 8px", borderRadius: 6, background: "var(--bg-subtle)", border: "1px solid var(--border)", fontFamily: "var(--font-mono)" }}>
          about
        </Link>
      </div>

      {/* New chat */}
      <div style={{ padding: "0 10px 10px" }}>
        <button onClick={() => startNewConversation()} style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
          padding: "9px 14px", borderRadius: 9, background: "var(--accent)", color: "#fff",
          border: "none", cursor: "pointer", fontFamily: "var(--font-body)", fontWeight: 600,
          fontSize: 13, transition: "opacity 0.15s",
        }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.88")}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          New conversation
        </button>
      </div>

      {/* Search */}
      <div style={{ padding: "0 10px 8px" }}>
        <div style={{ position: "relative" }}>
          <svg style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)", pointerEvents: "none" }} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            ref={searchRef}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search… (⌘K)"
            style={{
              width: "100%", padding: "7px 28px 7px 28px", borderRadius: 7,
              border: "1px solid var(--border)", background: "var(--bg-subtle)",
              color: "var(--text-primary)", fontSize: 12, fontFamily: "var(--font-body)",
              outline: "none", transition: "border-color 0.15s",
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = "var(--accent)")}
            onBlur={(e)  => (e.currentTarget.style.borderColor = "var(--border)")}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} style={{
              position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
              background: "none", border: "none", cursor: "pointer",
              color: "var(--text-tertiary)", fontSize: 14, lineHeight: 1, padding: 0,
            }}>×</button>
          )}
        </div>
        {searchQuery && (
          <div style={{ fontSize: 10, color: "var(--text-tertiary)", marginTop: 4, fontFamily: "var(--font-mono)", padding: "0 2px" }}>
            {filtered.length} result{filtered.length !== 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Conversation list */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0 6px" }}>
        {allConversations.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 16px", color: "var(--text-tertiary)", fontSize: 12 }}>
            {searchQuery ? "No conversations match" : "No conversations yet.\nStart chatting!"}
          </div>
        ) : (
          allConversations.map((c) => (
            <ConvItem
              key={c.id}
              conv={c}
              isActive={c.id === activeConversationId}
              onClick={() => setActiveConversation(c.id)}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div style={{ padding: "10px 12px", borderTop: "1px solid var(--border)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {["LangGraph", "Groq LPU", "Next.js 15", "Neon DB"].map((t) => (
            <span key={t} style={{
              fontSize: 9, fontFamily: "var(--font-mono)", padding: "2px 6px", borderRadius: 4,
              background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--text-tertiary)",
            }}>{t}</span>
          ))}
        </div>
      </div>
    </aside>
  );
}

function ConvItem({ conv, isActive, onClick }: { conv: Conversation; isActive: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%", display: "block", textAlign: "left",
        padding: "8px 10px", borderRadius: 8, border: "none",
        cursor: "pointer", marginBottom: 1,
        background: isActive ? "var(--accent-light)" : "transparent",
        transition: "background 0.12s",
      }}
      onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = "var(--bg-subtle)"; }}
      onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
    >
      <div style={{
        fontSize: 12, fontWeight: 500, marginBottom: 2,
        color: isActive ? "var(--accent)" : "var(--text-primary)",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
      }}>
        {truncate(conv.title, 34)}
      </div>
      <div style={{ fontSize: 10, color: "var(--text-tertiary)", display: "flex", gap: 5, alignItems: "center" }}>
        <span>{formatTimestamp(conv.updatedAt)}</span>
        {conv.messageCount > 0 && (
          <>
            <span style={{ color: "var(--border-strong)" }}>·</span>
            <span>{conv.messageCount} msg{conv.messageCount !== 1 ? "s" : ""}</span>
          </>
        )}
      </div>
      {conv.lastMessage && (
        <div style={{ fontSize: 10, color: "var(--text-tertiary)", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {truncate(conv.lastMessage, 40)}
        </div>
      )}
    </button>
  );
}
