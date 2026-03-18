# NEXUS — Multi-Agent Personal Assistant

A production-grade AI assistant that routes tasks between four specialized agents using **LangGraph** for stateful orchestration, **Groq** for ultra-fast inference, and **Next.js 15** for a real-time streaming UI.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│  Browser (Next.js 15 App Router + React + TypeScript)       │
│  ┌──────────┐  ┌──────────────────┐  ┌─────────────────┐   │
│  │ Sidebar  │  │  Chat Window     │  │  Agent Trace    │   │
│  │(history) │  │(messages+stream) │  │  Panel (live)   │   │
│  └──────────┘  └────────┬─────────┘  └────────┬────────┘   │
│                Zustand store (global state)                 │
│                         │ useChat() hook                    │
└─────────────────────────┼───────────────────────────────────┘
                          │ POST /api/chat  (SSE stream)
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  Next.js API Route (Edge-compatible Node.js runtime)        │
│  ReadableStream → text/event-stream → StreamEvent[]         │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  LangGraph Supervisor Graph                                  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Supervisor Node (routes + synthesizes)              │   │
│  │       ↓           ↓           ↓           ↓          │   │
│  │  Researcher   Writer     Calculator   Scheduler      │   │
│  │  (web/wiki)  (email/doc) (math/stats) (calendar)     │   │
│  │       └───────────────────────────────┘              │   │
│  │  Human Approval Gate (HITL checkpoint)               │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────┬──────────────────────────────────────────────────┘
           │
    ┌──────┴──────┐    ┌──────────────────┐    ┌────────────┐
    │ Groq LPU™  │    │ LangChain Tools  │    │  Neon DB   │
    │ (llama-70b)│    │ (DynStructTool)  │    │  Prisma    │
    └────────────┘    └──────────────────┘    └────────────┘
```

---

## How Each Technology Is Used

### LangGraph (Core Orchestration)
**Why:** LangGraph provides stateful, cyclical execution graphs — essential for multi-agent coordination where agents need to call tools, loop back, and wait for human input.

**What it does:**
- Defines a `GraphState` that flows through supervisor → specialist agent → approval gate
- The **Supervisor Node** uses an LLM to analyze the user request and emit a routing decision (JSON) pointing to the correct specialist
- Each **Agent Node** runs an agentic loop: `LLM.bindTools(tools)` → invoke → parse tool calls → execute tools → feed results back → repeat until no more tool calls
- The **Human-in-the-Loop gate** pauses execution and emits an `approval_needed` SSE event when an agent wants to call an action tool (send email, create calendar event)
- `runGraph()` in `src/lib/graph/supervisor-graph.ts` is the entry point

### LangChain (Tools + LLM Abstraction)
**Why:** LangChain's `DynamicStructuredTool` provides Zod-schema-validated tool definitions with automatic JSON parsing, and `ChatGroq` wraps the Groq API with a standard LangChain interface.

**What it does:**
- **Researcher tools:** `web_search`, `wikipedia_search`, `news_search`
- **Writer tools:** `draft_email` (approval-required), `format_document`
- **Calculator tools:** `calculate` (safe eval), `unit_convert`, `statistics`
- **Scheduler tools:** `get_calendar`, `create_event` (approval-required), `check_availability`
- `llm.bindTools(tools)` passes tool schemas to Groq so the LLM can decide when and how to call them

### Groq (LLM Inference)
**Why:** Groq's LPU™ (Language Processing Unit) provides sub-second inference for the 70B parameter Llama model, making real-time streaming feel instant rather than sluggish.

**What it does:**
- Powers every agent node via `ChatGroq` from `@langchain/groq`
- Model: `llama-3.3-70b-versatile` — strong reasoning for routing + tool use
- Each node gets a specialized system prompt tuned for its role
- Temperature: `0.1` for deterministic tool calling, slightly higher for creative agents

### Vercel AI SDK (Streaming)
**Why:** The Vercel AI SDK's streaming primitives (conceptually — we use a custom `ReadableStream`) enable true server-sent events (SSE) that push each agent step to the client as it happens.

**What it does:**
- The API route creates a `ReadableStream` that encodes `StreamEvent` objects as `data: {...}\n\n` SSE lines
- Events include: `agent_start`, `agent_step`, `approval_needed`, `text_delta`, `final_answer`, `error`, `done`
- The `useChat` hook in the frontend reads this stream via `response.body.getReader()` and updates Zustand state per event
- Gives the UI a live view into every tool call, routing decision, and approval request

### Next.js 15 + React + TypeScript (Frontend)
**Why:** Next.js App Router with React Server Components for the layout, client components for the interactive chat UI, and TypeScript for end-to-end type safety.

**Key patterns used:**
- **App Router** with `layout.tsx` + `page.tsx` — no `pages/` directory
- **API Routes** at `app/api/chat/route.ts` — standard `Request`/`Response` objects
- **Client components** marked with `"use client"` for all interactive UI
- **Zustand** for global state (messages, agent steps, approval requests) — avoids prop drilling
- **Custom hooks** (`useChat`) encapsulate all streaming + side effects
- **`useCallback`** on all event handlers to prevent unnecessary re-renders
- **`useRef`** for the abort controller (doesn't need to trigger re-renders)
- Strict TypeScript with `AgentType`, `StreamEvent`, `AgentStep` etc. in `src/types/index.ts`

### Prisma ORM + Neon DB (Persistence)
**Why:** Neon is a serverless PostgreSQL provider that works perfectly with Next.js serverless functions (no connection pool management needed). Prisma provides type-safe DB access with auto-generated client from the schema.

**What it does:**
- `Conversation` → stores chat sessions with title + timestamps
- `Message` → stores user/assistant messages with `agentSteps` as JSONB
- `AgentExecution` → audit log of every agent run with duration + token counts
- `ApprovalRequest` → tracks HITL approval requests with status
- Persistence is **non-blocking** — `persistConversation()` is called with `fire-and-forget` so it doesn't block the SSE stream

---

## Project Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout with metadata
│   ├── page.tsx                # Main app page (assembles all panels)
│   ├── globals.css             # Design system CSS variables + utilities
│   └── api/
│       ├── chat/route.ts       # POST: streaming SSE endpoint
│       └── agents/route.ts     # GET: agent config + tool definitions
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx         # Left sidebar: conversation list
│   │   └── Header.tsx          # Top bar: active agent + nav
│   ├── chat/
│   │   ├── ChatWindow.tsx      # Center: message list + welcome screen
│   │   ├── ChatMessage.tsx     # Individual message bubble (user/assistant)
│   │   └── ChatInput.tsx       # Text input with suggestions + send
│   └── agents/
│       ├── AgentPanel.tsx      # Right sidebar: live execution trace
│       ├── AgentStepCard.tsx   # Individual step (collapsible, with tool I/O)
│       ├── AgentStatusBadge.tsx# Colored badge with agent type
│       └── ApprovalDialog.tsx  # HITL approval UI (approve/reject)
├── hooks/
│   └── useChat.ts              # Custom hook: SSE parsing + store updates
├── lib/
│   ├── agents/
│   │   └── config.ts           # Agent configs + system prompts
│   ├── graph/
│   │   └── supervisor-graph.ts # LangGraph nodes + runGraph() orchestrator
│   ├── tools/
│   │   └── index.ts            # All LangChain DynamicStructuredTools
│   └── utils/
│       ├── index.ts            # cn(), formatTimestamp(), AGENT_COLORS
│       └── prisma.ts           # Prisma client singleton
├── store/
│   └── index.ts                # Zustand store (all global state + actions)
└── types/
    └── index.ts                # All TypeScript interfaces
prisma/
└── schema.prisma               # DB schema for Neon PostgreSQL
```

---

## Setup & Installation

### Prerequisites
- Node.js 18+
- A [Groq API key](https://console.groq.com) (free tier available)
- A [Neon database](https://neon.tech) (free tier available)

### 1. Clone and install
```bash
git clone <your-repo>
cd multi-agent-assistant
npm install
```

### 2. Configure environment
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
GROQ_API_KEY=gsk_...your_key_here...
DATABASE_URL=postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require
DIRECT_URL=postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require
```

### 3. Set up the database
```bash
npm run db:generate   # Generate Prisma client
npm run db:push       # Push schema to Neon DB
```

### 4. Run the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Example Queries

| Query | Routed To | Tools Called |
|-------|-----------|--------------|
| "What's the latest news on AI models?" | Researcher | `web_search`, `news_search` |
| "Draft an email to my team about the project delay" | Writer | `draft_email` (requires approval) |
| "Calculate compound interest on $50k at 6% for 20 years" | Calculator | `calculate` |
| "Schedule a 1-hour meeting with my team next Monday at 10am" | Scheduler | `check_availability`, `create_event` (requires approval) |
| "Convert 100 miles to kilometers" | Calculator | `unit_convert` |
| "Research TypeScript vs JavaScript and write a summary" | Researcher → Writer | `web_search`, `format_document` |

---

## Key Design Decisions

### Why not use the official LangGraph.js server?
We run the graph inline in the Next.js API route for simplicity and to maintain full control over the SSE stream. For production with high concurrency, you'd extract this to a dedicated LangGraph server or background worker.

### Why Zustand over React Context or Redux?
Zustand has minimal boilerplate, great TypeScript support, and doesn't cause the "context hell" re-render issues. The `useAppStore` hook gives any component direct access to global state without prop drilling.

### Why fire-and-forget for DB writes?
The SSE stream must stay responsive. A slow DB write shouldn't delay the client from seeing the final answer. Errors are logged but non-fatal — the app works fine without DB persistence configured.

### Why custom SSE instead of Vercel AI SDK's `streamText`?
We need to stream structured events (agent steps, approval requests, tool results) alongside text deltas. The Vercel AI SDK's `streamText` is optimized for pure text streams. Our custom `ReadableStream` gives full control over the event protocol.
