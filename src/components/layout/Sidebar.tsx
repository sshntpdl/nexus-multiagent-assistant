// src/components/layout/Sidebar.tsx
"use client";

import React from "react";
import {
  Plus, MessageSquare, Settings, ChevronLeft, Bot,
  Search, Hash, Zap, ExternalLink
} from "lucide-react";
import { cn, formatTimestamp, truncate } from "@/lib/utils";
import { useAppStore } from "@/store";
import type { Conversation } from "@/types";

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onNewConversation: () => void;
  onSelectConversation: (id: string) => void;
}

function ConversationItem({
  conversation,
  isActive,
  onClick,
}: {
  conversation: Conversation;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-start gap-3 px-3 py-2.5 rounded-xl",
        "text-left transition-all duration-150 group",
        isActive
          ? "bg-indigo-500/10 border border-indigo-500/20 text-slate-200"
          : "hover:bg-slate-800/60 border border-transparent text-slate-400 hover:text-slate-300"
      )}
    >
      <div className={cn(
        "w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5",
        isActive ? "bg-indigo-500/20" : "bg-slate-800 group-hover:bg-slate-700"
      )}>
        <MessageSquare className={cn(
          "w-3 h-3",
          isActive ? "text-indigo-400" : "text-slate-600 group-hover:text-slate-500"
        )} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium truncate leading-tight mb-0.5">
          {truncate(conversation.title, 40)}
        </p>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-slate-600">
            {formatTimestamp(conversation.updatedAt)}
          </span>
          {conversation.messageCount > 0 && (
            <>
              <span className="text-slate-700">·</span>
              <span className="text-[10px] text-slate-600">
                {conversation.messageCount} msg{conversation.messageCount !== 1 ? "s" : ""}
              </span>
            </>
          )}
        </div>
        {conversation.lastMessage && (
          <p className="text-[10px] text-slate-600 truncate mt-0.5 leading-tight">
            {truncate(conversation.lastMessage, 50)}
          </p>
        )}
      </div>
    </button>
  );
}

function TechBadge({ name, color }: { name: string; color: string }) {
  return (
    <span className={cn(
      "text-[9px] font-mono px-1.5 py-0.5 rounded-full",
      color
    )}>
      {name}
    </span>
  );
}

export function Sidebar({
  conversations,
  activeConversationId,
  onNewConversation,
  onSelectConversation,
}: SidebarProps) {
  const { sidebarOpen, setSidebarOpen } = useAppStore();

  return (
    <aside className={cn(
      "flex flex-col h-full border-r border-white/5",
      "transition-all duration-300",
      sidebarOpen ? "w-64 xl:w-72" : "w-0 overflow-hidden"
    )}>
      <div className="flex flex-col h-full min-w-[256px]">
        {/* Logo header */}
        <div className="flex items-center justify-between px-4 py-4 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 flex items-center justify-center">
              <Bot className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-sm font-display font-bold text-slate-200 tracking-tight">
                NEXUS
              </h1>
              <p className="text-[9px] text-slate-600 font-mono">multi-agent</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-slate-800 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* New conversation button */}
        <div className="px-3 mb-3 flex-shrink-0">
          <button
            onClick={onNewConversation}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2.5 rounded-xl",
              "bg-indigo-600/15 border border-indigo-500/20",
              "text-indigo-400 text-xs font-medium font-display",
              "hover:bg-indigo-600/25 hover:border-indigo-500/30",
              "transition-all duration-150 active:scale-[0.98]"
            )}
          >
            <Plus className="w-4 h-4" />
            New Conversation
          </button>
        </div>

        {/* Search (decorative) */}
        <div className="px-3 mb-3 flex-shrink-0">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/40 border border-slate-700/40">
            <Search className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-xs text-slate-600">Search conversations</span>
          </div>
        </div>

        {/* Conversations section label */}
        <div className="px-4 mb-2 flex-shrink-0">
          <div className="flex items-center gap-1.5">
            <Hash className="w-3 h-3 text-slate-700" />
            <span className="text-[10px] font-mono text-slate-700 uppercase tracking-wider">
              Recent
            </span>
          </div>
        </div>

        {/* Conversations list */}
        <div className="flex-1 overflow-y-auto px-3 space-y-1">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <div className="w-10 h-10 rounded-xl bg-slate-800/60 flex items-center justify-center mb-3">
                <MessageSquare className="w-5 h-5 text-slate-600" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                No conversations yet. Start by asking a question!
              </p>
            </div>
          ) : (
            conversations.map((conv) => (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                isActive={conv.id === activeConversationId}
                onClick={() => onSelectConversation(conv.id)}
              />
            ))
          )}
        </div>

        {/* Tech stack footer */}
        <div className="px-4 py-4 border-t border-white/5 flex-shrink-0 space-y-3">
          {/* Tech badges */}
          <div>
            <p className="text-[9px] font-mono text-slate-700 uppercase tracking-wider mb-2">
              Powered by
            </p>
            <div className="flex flex-wrap gap-1">
              <TechBadge name="LangGraph" color="bg-indigo-500/15 text-indigo-500" />
              <TechBadge name="LangChain" color="bg-violet-500/15 text-violet-500" />
              <TechBadge name="Groq" color="bg-emerald-500/15 text-emerald-500" />
              <TechBadge name="Vercel AI" color="bg-slate-600/30 text-slate-500" />
              <TechBadge name="Next.js 15" color="bg-slate-700/40 text-slate-500" />
              <TechBadge name="Neon DB" color="bg-teal-500/15 text-teal-500" />
            </div>
          </div>

          {/* Speed indicator */}
          <div className="flex items-center gap-2 py-2 px-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
            <Zap className="w-3 h-3 text-emerald-500" />
            <div>
              <p className="text-[10px] text-emerald-500 font-mono font-medium">Groq LPU™</p>
              <p className="text-[9px] text-slate-600">llama-3.3-70b-versatile</p>
            </div>
          </div>

          {/* Settings */}
          <button className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-slate-800/40 transition-colors text-xs">
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
