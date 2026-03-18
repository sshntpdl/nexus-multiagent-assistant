"use client";
import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import type { ChatMessage, AgentStep, ApprovalRequest, Conversation, AgentType } from "@/types";

function genSessionId() {
  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

interface AppState {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: ChatMessage[];
  sessionId: string;
  isProcessing: boolean;
  currentAgent: AgentType | null;
  agentSteps: AgentStep[];
  streamingText: string;
  pendingApproval: ApprovalRequest | null;
  // Stores the full approval context so it can be sent back to the server on resume
  pendingApprovalContext: ApprovalRequest | null;
  sidebarOpen: boolean;
  agentPanelOpen: boolean;
  searchQuery: string;

  addMessage: (m: Omit<ChatMessage, "id" | "timestamp">) => ChatMessage;
  updateMessage: (id: string, u: Partial<ChatMessage>) => void;
  addAgentStep: (s: AgentStep) => void;
  clearAgentSteps: () => void;
  setCurrentAgent: (a: AgentType | null) => void;
  setProcessing: (v: boolean) => void;
  setPendingApproval: (a: ApprovalRequest | null) => void;
  setStreamingText: (t: string) => void;
  appendStreamingText: (d: string) => void;
  setSidebarOpen: (v: boolean) => void;
  setAgentPanelOpen: (v: boolean) => void;
  setSearchQuery: (q: string) => void;
  startNewConversation: () => string;
  setActiveConversation: (id: string) => void;
  addConversation: (c: Conversation) => void;
  updateConversation: (id: string, u: Partial<Conversation>) => void;
  filteredConversations: () => Conversation[];
}

export const useAppStore = create<AppState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messages: [],
  sessionId: genSessionId(),
  isProcessing: false,
  currentAgent: null,
  agentSteps: [],
  streamingText: "",
  pendingApproval: null,
  pendingApprovalContext: null,
  sidebarOpen: true,
  agentPanelOpen: true,
  searchQuery: "",

  addMessage: (m) => {
    const msg: ChatMessage = { id: uuidv4(), timestamp: Date.now(), ...m };
    set((s) => ({ messages: [...s.messages, msg] }));
    return msg;
  },
  updateMessage: (id, u) =>
    set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, ...u } : m)) })),
  addAgentStep: (step) => set((s) => ({ agentSteps: [...s.agentSteps, step] })),
  clearAgentSteps: () => set({ agentSteps: [] }),
  setCurrentAgent: (a) => set({ currentAgent: a }),
  setProcessing: (v) => set((s) => ({
    isProcessing: v,
    ...(!v ? { currentAgent: null, streamingText: "" } : {}),
  })),
  // Store both the display approval and the full context (with _resumeContext)
  setPendingApproval: (a) => set({
    pendingApproval: a,
    pendingApprovalContext: a, // keep full object including _resumeContext
  }),
  setStreamingText: (t) => set({ streamingText: t }),
  appendStreamingText: (d) => set((s) => ({ streamingText: s.streamingText + d })),
  setSidebarOpen: (v) => set({ sidebarOpen: v }),
  setAgentPanelOpen: (v) => set({ agentPanelOpen: v }),
  setSearchQuery: (q) => set({ searchQuery: q }),

  startNewConversation: () => {
    const id = uuidv4();
    const conv: Conversation = { id, title: "New conversation", createdAt: Date.now(), updatedAt: Date.now(), messageCount: 0 };
    set((s) => ({
      conversations: [conv, ...s.conversations],
      activeConversationId: id,
      messages: [],
      agentSteps: [],
      pendingApproval: null,
      pendingApprovalContext: null,
      sessionId: genSessionId(),
    }));
    return id;
  },
  setActiveConversation: (id) => set({ activeConversationId: id }),
  addConversation: (c) =>
    set((s) => ({ conversations: [c, ...s.conversations.filter((x) => x.id !== c.id)] })),
  updateConversation: (id, u) =>
    set((s) => ({ conversations: s.conversations.map((c) => (c.id === id ? { ...c, ...u } : c)) })),

  filteredConversations: () => {
    const { conversations, searchQuery } = get();
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter(
      (c) => c.title.toLowerCase().includes(q) || (c.lastMessage ?? "").toLowerCase().includes(q)
    );
  },
}));
