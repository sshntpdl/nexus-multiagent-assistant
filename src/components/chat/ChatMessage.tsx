// src/components/chat/ChatMessage.tsx
"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { User, Bot, ChevronDown, ChevronRight, Sparkles } from "lucide-react";
import { cn, AGENT_COLORS, AGENT_ICONS, formatTimestamp } from "@/lib/utils";
import { AgentStatusBadge } from "@/components/agents/AgentStatusBadge";
import type { ChatMessage as ChatMessageType } from "@/types";

interface ChatMessageProps {
  message: ChatMessageType;
}

function UserMessage({ message }: { message: ChatMessageType }) {
  return (
    <div className="flex justify-end gap-3 group">
      <div className="max-w-[75%] flex flex-col items-end gap-1">
        <div className={cn(
          "px-4 py-3 rounded-2xl rounded-tr-sm",
          "bg-indigo-600/20 border border-indigo-500/20",
          "text-slate-200 text-sm leading-relaxed"
        )}>
          {message.content}
        </div>
        <span className="text-[10px] text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
          {formatTimestamp(message.timestamp)}
        </span>
      </div>
      <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
        <User className="w-4 h-4 text-indigo-400" />
      </div>
    </div>
  );
}

function AgentStepsSummary({ steps }: { steps: ChatMessageType["agentSteps"] }) {
  const [expanded, setExpanded] = useState(false);
  if (!steps || steps.length === 0) return null;

  // Get unique agents used
  const agentsUsed = [...new Set(steps.map(s => s.agentType))];
  const toolsUsed = steps.filter(s => s.stepType === "tool_call").map(s => s.toolName).filter(Boolean);

  return (
    <div className="mt-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          "flex items-center gap-2 text-[11px] text-slate-500 hover:text-slate-400",
          "py-1 px-2 rounded-lg hover:bg-white/5 transition-all duration-150",
          "w-full text-left"
        )}
      >
        {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        <Sparkles className="w-3 h-3 text-indigo-500" />
        <span className="font-mono">{steps.length} steps</span>
        <span className="text-slate-600">·</span>
        <div className="flex gap-1">
          {agentsUsed.map(type => (
            <span key={type} className="text-xs">{AGENT_ICONS[type]}</span>
          ))}
        </div>
        {toolsUsed.length > 0 && (
          <>
            <span className="text-slate-600">·</span>
            <span className="font-mono">{toolsUsed.length} tool{toolsUsed.length !== 1 ? "s" : ""}</span>
          </>
        )}
      </button>

      {expanded && (
        <div className="mt-2 pl-2 border-l-2 border-slate-700/50 space-y-1.5">
          {steps.map((step, i) => {
            const colors = AGENT_COLORS[step.agentType];
            return (
              <div key={step.id} className="flex items-start gap-2 text-xs">
                <span className="text-slate-600 font-mono w-5 text-right flex-shrink-0">
                  {i + 1}.
                </span>
                <span className={cn(
                  "flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded font-mono",
                  colors.badge
                )}>
                  {AGENT_ICONS[step.agentType]} {step.agentType}
                </span>
                <span className="text-slate-400 leading-tight">
                  {step.toolName ? (
                    <>
                      <code className="text-slate-300 font-mono text-[11px]">{step.toolName}</code>
                      <span className="text-slate-600"> — {step.stepType.replace("_", " ")}</span>
                    </>
                  ) : (
                    <span className="line-clamp-1">{step.content}</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AssistantMessage({ message }: { message: ChatMessageType }) {
  const isStreaming = message.isStreaming;
  const hasSteps = message.agentSteps && message.agentSteps.length > 0;

  // Find the primary agent used
  const primaryAgent = message.agentSteps?.find(
    s => s.stepType === "response" || s.stepType === "complete"
  )?.agentType;

  return (
    <div className="flex gap-3 group">
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/20 flex items-center justify-center flex-shrink-0 relative">
        <Bot className="w-4 h-4 text-indigo-400" />
        {isStreaming && (
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-indigo-500 rounded-full animate-pulse" />
        )}
      </div>

      <div className="flex-1 max-w-[85%] space-y-1">
        {/* Agent badge */}
        {primaryAgent && !isStreaming && (
          <AgentStatusBadge agentType={primaryAgent} />
        )}

        {/* Message content */}
        <div className={cn(
          "px-4 py-3 rounded-2xl rounded-tl-sm",
          "bg-slate-800/60 border border-slate-700/50",
          isStreaming && "streaming-cursor"
        )}>
          {message.content ? (
            <div className="message-content text-sm text-slate-200 leading-relaxed">
              <ReactMarkdown
                components={{
                  // Custom code block
                  code({ node, inline, className, children, ...props }: {
                    node?: unknown;
                    inline?: boolean;
                    className?: string;
                    children?: React.ReactNode;
                  }) {
                    return inline ? (
                      <code className="bg-slate-900 text-indigo-300 px-1 py-0.5 rounded text-[0.85em] font-mono" {...props}>
                        {children}
                      </code>
                    ) : (
                      <pre className="bg-slate-900/80 border border-slate-700 rounded-lg p-3 overflow-x-auto my-2">
                        <code className="text-slate-300 text-[0.8em] font-mono" {...props}>{children}</code>
                      </pre>
                    );
                  },
                  // Custom link
                  a({ href, children }) {
                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                      >
                        {children}
                      </a>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          ) : isStreaming ? (
            <div className="flex gap-1 py-1">
              {[0, 1, 2].map(i => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-slate-600 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          ) : null}
        </div>

        {/* Agent steps summary (collapsed by default) */}
        {!isStreaming && hasSteps && (
          <AgentStepsSummary steps={message.agentSteps} />
        )}

        {/* Timestamp */}
        <span className="text-[10px] text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity pl-1">
          {formatTimestamp(message.timestamp)}
        </span>
      </div>
    </div>
  );
}

export function ChatMessageComponent({ message }: ChatMessageProps) {
  if (message.role === "user") {
    return <UserMessage message={message} />;
  }
  return <AssistantMessage message={message} />;
}
