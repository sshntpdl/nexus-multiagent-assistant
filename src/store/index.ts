// src/store/index.ts
import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import type {
  ChatMessage,
  AgentStep,
  ApprovalRequest,
  Conversation,
  AgentType,
} from "@/types";
import { generateSessionId } from "@/lib/utils";

interface AppState {
  // ── Conversations ──────────────────────────────────────────────────────────
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: ChatMessage[];

  // ── Session ────────────────────────────────────────────────────────────────
  sessionId: string;

  // ── Agent Execution ────────────────────────────────────────────────────────
  isProcessing: boolean;
  currentAgent: AgentType | null;
  agentSteps: AgentStep[];
  streamingText: string;

  // ── Approval ───────────────────────────────────────────────────────────────
  pendingApproval: ApprovalRequest | null;

  // ── UI State ───────────────────────────────────────────────────────────────
  sidebarOpen: boolean;
  agentPanelOpen: boolean;

  // ── Actions ────────────────────────────────────────────────────────────────
  addMessage: (message: Omit<ChatMessage, "id" | "timestamp">) => ChatMessage;
  updateMessage: (id: string, updates: Partial<ChatMessage>) => void;
  addAgentStep: (step: AgentStep) => void;
  clearAgentSteps: () => void;
  setCurrentAgent: (agent: AgentType | null) => void;
  setProcessing: (isProcessing: boolean) => void;
  setPendingApproval: (approval: ApprovalRequest | null) => void;
  setStreamingText: (text: string) => void;
  appendStreamingText: (delta: string) => void;
  setSidebarOpen: (open: boolean) => void;
  setAgentPanelOpen: (open: boolean) => void;
  startNewConversation: () => string;
  setActiveConversation: (id: string) => void;
  addConversation: (conversation: Conversation) => void;
  updateConversation: (id: string, updates: Partial<Conversation>) => void;
  resetSession: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // ── Initial State ──────────────────────────────────────────────────────────
  conversations: [],
  activeConversationId: null,
  messages: [],
  sessionId: generateSessionId(),
  isProcessing: false,
  currentAgent: null,
  agentSteps: [],
  streamingText: "",
  pendingApproval: null,
  sidebarOpen: true,
  agentPanelOpen: true,

  // ── Message Actions ────────────────────────────────────────────────────────
  addMessage: (message) => {
    const newMessage: ChatMessage = {
      id: uuidv4(),
      timestamp: Date.now(),
      ...message,
    };
    set((state) => ({ messages: [...state.messages, newMessage] }));
    return newMessage;
  },

  updateMessage: (id, updates) => {
    set((state) => ({
      messages: state.messages.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
  },

  // ── Agent Step Actions ─────────────────────────────────────────────────────
  addAgentStep: (step) => {
    set((state) => ({ agentSteps: [...state.agentSteps, step] }));
  },

  clearAgentSteps: () => {
    set({ agentSteps: [] });
  },

  setCurrentAgent: (agent) => {
    set({ currentAgent: agent });
  },

  // ── Processing Actions ─────────────────────────────────────────────────────
  setProcessing: (isProcessing) => {
    set({ isProcessing });
    if (!isProcessing) {
      set({ currentAgent: null, streamingText: "" });
    }
  },

  setPendingApproval: (approval) => {
    set({ pendingApproval: approval, isProcessing: approval !== null ? true : false });
  },

  // ── Streaming Actions ──────────────────────────────────────────────────────
  setStreamingText: (text) => {
    set({ streamingText: text });
  },

  appendStreamingText: (delta) => {
    set((state) => ({ streamingText: state.streamingText + delta }));
  },

  // ── UI Actions ─────────────────────────────────────────────────────────────
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setAgentPanelOpen: (open) => set({ agentPanelOpen: open }),

  // ── Conversation Actions ───────────────────────────────────────────────────
  startNewConversation: () => {
    const id = uuidv4();
    const newConversation: Conversation = {
      id,
      title: "New conversation",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messageCount: 0,
    };
    set((state) => ({
      conversations: [newConversation, ...state.conversations],
      activeConversationId: id,
      messages: [],
      agentSteps: [],
      pendingApproval: null,
      sessionId: generateSessionId(),
    }));
    return id;
  },

  setActiveConversation: (id) => {
    set({ activeConversationId: id });
  },

  addConversation: (conversation) => {
    set((state) => ({
      conversations: [
        conversation,
        ...state.conversations.filter((c) => c.id !== conversation.id),
      ],
    }));
  },

  updateConversation: (id, updates) => {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    }));
  },

  resetSession: () => {
    set({
      isProcessing: false,
      currentAgent: null,
      agentSteps: [],
      streamingText: "",
      pendingApproval: null,
      sessionId: generateSessionId(),
    });
  },
}));
