// src/components/chat/ChatInput.tsx
"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { Send, Square, Paperclip, Mic } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSend: (message: string) => void;
  onStop: () => void;
  isProcessing: boolean;
  disabled?: boolean;
}

const SUGGESTIONS = [
  "Search for the latest AI breakthroughs in 2025",
  "Draft a professional email to reschedule a meeting",
  "Calculate compound interest: $10,000 at 7% for 10 years",
  "Schedule a team sync meeting for next Monday at 2pm",
  "What are the key differences between LangChain and LangGraph?",
  "Convert 150 USD to EUR and GBP",
];

export function ChatInput({ onSend, onStop, isProcessing, disabled }: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }, [value]);

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isProcessing) return;
    onSend(trimmed);
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [value, isProcessing, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = (suggestion: string) => {
    setValue(suggestion);
    textareaRef.current?.focus();
  };

  return (
    <div className="space-y-3">
      {/* Suggestion chips - show when idle and empty */}
      {!isProcessing && !value && (
        <div className="flex flex-wrap gap-2 px-1">
          {SUGGESTIONS.slice(0, 3).map((suggestion, i) => (
            <button
              key={i}
              onClick={() => handleSuggestion(suggestion)}
              className={cn(
                "text-[11px] text-slate-500 hover:text-slate-300",
                "px-2.5 py-1.5 rounded-lg",
                "bg-slate-800/40 hover:bg-slate-700/50",
                "border border-slate-700/40 hover:border-slate-600/60",
                "transition-all duration-150 text-left",
                "max-w-[calc(50%-4px)] truncate"
              )}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Input area */}
      <div className={cn(
        "relative flex items-end gap-2 rounded-2xl",
        "bg-slate-800/60 border",
        "transition-all duration-200",
        isProcessing
          ? "border-indigo-500/30 shadow-[0_0_20px_hsl(244_70%_66%/0.1)]"
          : "border-slate-700/60 hover:border-slate-600/80 focus-within:border-indigo-500/40 focus-within:shadow-[0_0_20px_hsl(244_70%_66%/0.08)]"
      )}>
        {/* Left actions */}
        <div className="flex items-center gap-1 pl-3 pb-3 pt-3 flex-shrink-0">
          <button
            type="button"
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-white/5 transition-colors"
            title="Attach file"
          >
            <Paperclip className="w-4 h-4" />
          </button>
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={isProcessing ? "Agents are working..." : "Ask anything — research, write, calculate, schedule..."}
          rows={1}
          className={cn(
            "flex-1 bg-transparent outline-none resize-none",
            "text-sm text-slate-200 placeholder:text-slate-600",
            "py-3 pr-2 leading-relaxed",
            "min-h-[44px] max-h-[160px]",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            "font-sans"
          )}
        />

        {/* Right actions */}
        <div className="flex items-center gap-1 pr-2 pb-2 pt-2 flex-shrink-0">
          {isProcessing ? (
            <button
              onClick={onStop}
              className={cn(
                "flex items-center justify-center w-8 h-8 rounded-xl",
                "bg-red-500/20 border border-red-500/30 text-red-400",
                "hover:bg-red-500/30 transition-all duration-150",
                "active:scale-95"
              )}
              title="Stop generation"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!value.trim() || disabled}
              className={cn(
                "flex items-center justify-center w-8 h-8 rounded-xl",
                "transition-all duration-150 active:scale-95",
                value.trim() && !disabled
                  ? "bg-indigo-600 border border-indigo-500 text-white shadow-[0_0_12px_hsl(244_70%_66%/0.3)] hover:bg-indigo-500"
                  : "bg-slate-700/50 border border-slate-700 text-slate-600 cursor-not-allowed"
              )}
              title="Send message (Enter)"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Footer hint */}
      <div className="flex items-center justify-between px-1">
        <p className="text-[10px] text-slate-700">
          Press <kbd className="font-mono bg-slate-800 px-1 py-0.5 rounded text-slate-600">Enter</kbd> to send,{" "}
          <kbd className="font-mono bg-slate-800 px-1 py-0.5 rounded text-slate-600">Shift+Enter</kbd> for new line
        </p>
        <p className="text-[10px] text-slate-700">
          Powered by{" "}
          <span className="text-indigo-600 font-mono">LangGraph</span>
          {" · "}
          <span className="text-emerald-600 font-mono">Groq</span>
        </p>
      </div>
    </div>
  );
}
