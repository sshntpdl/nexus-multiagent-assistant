"use client";
import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { AGENTS, formatTimestamp, truncate } from "@/lib/utils";
import type { ChatMessage as Msg } from "@/types";

export function ChatMessageComponent({ message }: { message: Msg }) {
  return message.role === "user" ? <UserMsg msg={message} /> : <AssistantMsg msg={message} />;
}

function UserMsg({ msg }: { msg: Msg }) {
  return (
    <div className="animate-fade-up" style={{ display: "flex", justifyContent: "flex-end", gap: 10, padding: "2px 0" }}>
      <div style={{ maxWidth: "72%", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
        <div style={{
          padding: "10px 14px", borderRadius: "16px 16px 4px 16px",
          background: "var(--accent)", color: "#fff",
          fontSize: 14, lineHeight: 1.65, fontWeight: 400,
          boxShadow: "var(--shadow-md)",
        }}>
          {msg.content}
        </div>
        <span style={{ fontSize: 10, color: "var(--text-tertiary)" }}>{formatTimestamp(msg.timestamp)}</span>
      </div>
      <div style={{
        width: 32, height: 32, borderRadius: 10, flexShrink: 0,
        background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontSize: 13, fontWeight: 600,
      }}>U</div>
    </div>
  );
}

function AssistantMsg({ msg }: { msg: Msg }) {
  const [showSteps, setShowSteps] = useState(false);
  const hasSteps = (msg.agentSteps?.length ?? 0) > 0;
  const primaryAgent = msg.agentSteps?.find((s) => s.stepType === "response")?.agentType ?? "supervisor";
  const meta = AGENTS[primaryAgent];

  return (
    <div className="animate-fade-up" style={{ display: "flex", gap: 10, padding: "2px 0" }}>
      {/* Avatar */}
      <div style={{
        width: 32, height: 32, borderRadius: 10, flexShrink: 0,
        background: meta.bg, border: `1.5px solid ${meta.border}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: meta.color, fontSize: 14, fontWeight: 700, position: "relative",
      }}>
        {meta.icon}
        {msg.isStreaming && (
          <span style={{
            position: "absolute", bottom: -2, right: -2, width: 8, height: 8,
            borderRadius: "50%", background: "var(--accent)",
            border: "1.5px solid var(--bg-base)",
            animation: "pulse-dot 1s ease-in-out infinite",
          }} />
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Agent label */}
        {!msg.isStreaming && hasSteps && (
          <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: meta.pillText,
            marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
            {meta.icon} {meta.label}
          </div>
        )}

        {/* Bubble */}
        <div style={{
          padding: "11px 14px", borderRadius: "4px 16px 16px 16px",
          background: "var(--bg-elevated)", border: "1px solid var(--border)",
          boxShadow: "var(--shadow-sm)", maxWidth: "85%",
        }}>
          {msg.content ? (
            <div className={`prose-msg ${msg.isStreaming ? "streaming-cursor" : ""}`} style={{ fontSize: 14, color: "var(--text-primary)" }}>
              <ReactMarkdown components={{
                code({ inline, children, ...props }: { inline?: boolean; children?: React.ReactNode }) {
                  return inline
                    ? <code {...props}>{children}</code>
                    : <pre><code {...props}>{children}</code></pre>;
                },
                a({ href, children }) {
                  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
                },
              }}>
                {msg.content}
              </ReactMarkdown>
            </div>
          ) : msg.isStreaming ? (
            <div style={{ display: "flex", gap: 5, alignItems: "center", height: 20 }}>
              <span className="thinking-dot" /><span className="thinking-dot" /><span className="thinking-dot" />
            </div>
          ) : null}
        </div>

        {/* Steps toggle */}
        {!msg.isStreaming && hasSteps && (
          <button onClick={() => setShowSteps(!showSteps)} style={{
            marginTop: 6, display: "flex", alignItems: "center", gap: 5,
            background: "none", border: "none", cursor: "pointer", padding: "3px 0",
            color: "var(--text-tertiary)", fontSize: 11, fontFamily: "var(--font-mono)",
          }}>
            <span>{showSteps ? "▾" : "▸"}</span>
            <span>{msg.agentSteps!.length} steps</span>
            <span>·</span>
            <span>{[...new Set(msg.agentSteps!.map((s) => s.agentType))].map((t) => AGENTS[t].icon).join(" ")}</span>
            <span>·</span>
            <span>{msg.agentSteps!.filter((s) => s.stepType === "tool_call").length} tools</span>
          </button>
        )}

        {showSteps && hasSteps && (
          <div className="animate-fade-in" style={{ marginTop: 4, paddingLeft: 2, borderLeft: "2px solid var(--border)", marginLeft: 2 }}>
            {msg.agentSteps!.map((step, i) => {
              const m = AGENTS[step.agentType];
              return (
                <div key={step.id} style={{ display: "flex", gap: 6, padding: "3px 0 3px 8px", fontSize: 11 }}>
                  <span style={{ color: "var(--text-tertiary)", minWidth: 16 }}>{i + 1}.</span>
                  <span style={{ fontFamily: "var(--font-mono)", color: m.color, fontSize: 10 }}>{m.icon}</span>
                  <span style={{ color: "var(--text-secondary)" }}>
                    {step.toolName ? <><code style={{ fontFamily: "var(--font-mono)", fontSize: 10 }}>{step.toolName}</code> — {step.stepType.replace("_", " ")}</> : truncate(step.content, 60)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ fontSize: 10, color: "var(--text-tertiary)", marginTop: 4 }}>
          {formatTimestamp(msg.timestamp)}
        </div>
      </div>
    </div>
  );
}
