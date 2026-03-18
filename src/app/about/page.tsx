import type { Metadata } from "next";
import Link from "next/link";
import React from "react";

export const metadata: Metadata = { title: "About" };

const TECH = [
  { name: "LangGraph", badge: "Core", color: "#7C3AED", desc: "Stateful graph execution with supervisor + worker nodes, cycles, and conditional routing. Manages the entire multi-agent workflow as a typed state machine.", why: "Needed stateful cycles — LangChain alone is linear; LangGraph enables the supervisor→agent→approval→resume loop." },
  { name: "LangChain", badge: "Tools", color: "#0891B2", desc: "Tool abstraction layer providing structured schema definitions. We define 11 custom tools (search, email, calendar, math) that agents can invoke during their reasoning loop.", why: "Provides a unified interface for tool definition and execution across all agents without coupling to a specific LLM provider." },
  { name: "Groq LPU", badge: "Inference", color: "#059669", desc: "Runs llama-3.3-70b-versatile via Groq's Language Processing Unit — purpose-built silicon for sequential token generation. We call the API directly with native JSON Schema tools.", why: "Sub-second first-token latency makes the streaming feel instant. bindTools() was incompatible; direct fetch() to /v1/chat/completions solved tool-call format issues." },
  { name: "Vercel AI SDK", badge: "Streaming", color: "#D97706", desc: "Custom ReadableStream SSE endpoint pushes structured events (agent_step, approval_needed, text_delta, final_answer) to the client as they happen — not just text tokens.", why: "Standard streamText only streams plain text. We needed structured events for live agent trace updates, so we built a custom SSE protocol." },
  { name: "Next.js 15", badge: "Framework", color: "#2563EB", desc: "App Router with React Server Components for the layout, Client Components for all interactive UI. API routes handle streaming with Node.js runtime for long-lived connections.", why: "App Router + Server Actions + native fetch streaming in one framework. No Express needed — co-located API and UI." },
  { name: "Prisma + Neon", badge: "Database", color: "#DB2777", desc: "Prisma ORM with Neon serverless PostgreSQL. Stores conversations, messages with JSONB agent step traces, approval audit logs, and execution metrics.", why: "Neon's serverless model means no connection pool management in Next.js serverless functions. Prisma gives type-safe DB access with auto-generated client." },
];

const AGENTS = [
  { icon: "✦", name: "Supervisor", color: "#7C3AED", bg: "rgba(124,58,237,0.08)", border: "rgba(124,58,237,0.2)",
    role: "Orchestrator", desc: "Analyzes every user request, classifies intent, and emits a JSON routing decision pointing to the most capable specialist. Synthesizes the final response.",
    tools: ["Intent classification", "Agent routing", "Response synthesis"],
    prompt: "Routes based on keyword intent: information→Researcher, writing→Writer, numbers→Calculator, time→Scheduler." },
  { icon: "◎", name: "Researcher", color: "#0891B2", bg: "rgba(8,145,178,0.08)", border: "rgba(8,145,178,0.2)",
    role: "Information", desc: "Performs multi-source research using web search, Wikipedia lookups, and news aggregation. Synthesizes findings into structured, cited responses.",
    tools: ["web_search", "wikipedia_search", "news_search"],
    prompt: "Verify information from multiple sources. Flag uncertainty. Cite sources when possible." },
  { icon: "◈", name: "Writer", color: "#D97706", bg: "rgba(217,119,6,0.08)", border: "rgba(217,119,6,0.2)",
    role: "Content", desc: "Crafts professional written content — emails, reports, summaries, proposals. Email drafting triggers the human-in-the-loop approval gate before sending.",
    tools: ["draft_email ⚠", "format_document"],
    prompt: "Match tone to context. draft_email always requires human approval. Structure content with headers when appropriate." },
  { icon: "◆", name: "Calculator", color: "#059669", bg: "rgba(5,150,105,0.08)", border: "rgba(5,150,105,0.2)",
    role: "Computation", desc: "Executes precise mathematical computations via safe eval, multi-category unit conversions, and full statistical analysis on datasets.",
    tools: ["calculate", "unit_convert", "statistics"],
    prompt: "Show work step-by-step. Double-check critical calculations. Present results with appropriate units and context." },
  { icon: "◉", name: "Scheduler", color: "#DB2777", bg: "rgba(219,39,119,0.08)", border: "rgba(219,39,119,0.2)",
    role: "Calendar", desc: "Manages calendar operations — reading events, checking availability slots, and creating events. Event creation requires human approval before it commits.",
    tools: ["get_calendar", "check_availability", "create_event ⚠"],
    prompt: "Always check availability before scheduling. ⚠ create_event requires human approval. Timezone awareness is critical." },
];

const FLOW_STEPS = [
  { n: "01", title: "User sends message", desc: "React client calls POST /api/chat with the message text and session ID. The connection stays open as a Server-Sent Events stream." },
  { n: "02", title: "Supervisor routes", desc: "The Supervisor node sends the message to Groq with a JSON-only routing prompt. It parses the response and picks the specialist agent." },
  { n: "03", title: "Agent tool loop", desc: "The specialist agent calls Groq with its system prompt and tool schemas. Groq returns tool_calls; we execute the handlers and feed results back as role:tool messages." },
  { n: "04", title: "Approval gate", desc: "If the agent calls a write-action tool (draft_email, create_event), execution pauses. An approval_needed SSE event is sent to the client, which shows Approve / Reject buttons." },
  { n: "05", title: "Stream final answer", desc: "Once the agent completes, the final answer streams word-by-word as text_delta events for the typewriter effect. A final_answer event closes the loop." },
  { n: "06", title: "Persist to Neon", desc: "Fire-and-forget: the conversation, both messages, and full agent step trace are written to Neon PostgreSQL via Prisma without blocking the stream." },
];

export default function AboutPage() {
  return (
    <div className="about-gradient" style={{ minHeight: "100dvh", fontFamily: "var(--font-body)", color: "var(--text-primary)" }}>
      {/* Nav */}
      <nav style={{ position: "sticky", top: 0, zIndex: 50, borderBottom: "1px solid var(--border)", background: "color-mix(in srgb, var(--bg-base) 85%, transparent)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 24px", height: 52, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13, color: "#fff" }}>N</span>
            </div>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--text-primary)", letterSpacing: "-0.02em" }}>NEXUS</span>
            <span style={{ fontSize: 12, color: "var(--text-tertiary)", padding: "2px 8px", borderRadius: 99, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>About</span>
          </div>
          <Link href="/" style={{ fontSize: 13, fontWeight: 600, color: "var(--accent)", textDecoration: "none", padding: "7px 14px", borderRadius: 8, background: "var(--accent-light)", border: "1px solid var(--accent-mid)" }}>
            Open App →
          </Link>
        </div>
      </nav>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "60px 24px 80px" }}>

        {/* Hero */}
        <div style={{ textAlign: "center", marginBottom: 80 }}>
          <div style={{ display: "inline-block", padding: "4px 14px", borderRadius: 99, background: "var(--accent-light)", border: "1px solid var(--accent-mid)", fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--accent)", marginBottom: 20 }}>
            Multi-Agent Architecture
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "clamp(36px,6vw,60px)", color: "var(--text-primary)", margin: "0 0 16px", letterSpacing: "-0.04em", lineHeight: 1.05 }}>
            How NEXUS works
          </h1>
          <p style={{ fontSize: 17, color: "var(--text-secondary)", maxWidth: 580, margin: "0 auto", lineHeight: 1.7 }}>
            A production-grade AI assistant that decomposes your requests and routes them to specialized agents — each an expert in its domain — then synthesizes the results.
          </p>
        </div>

        {/* Architecture flow */}
        <Section title="Execution flow" subtitle="What happens from message to response">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 16 }}>
            {FLOW_STEPS.map((s) => (
              <div key={s.n} style={{ padding: "20px", borderRadius: 14, background: "var(--bg-surface)", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)", fontWeight: 700, marginBottom: 8, letterSpacing: "0.06em" }}>{s.n}</div>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 15, color: "var(--text-primary)", marginBottom: 6 }}>{s.title}</div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.65 }}>{s.desc}</div>
              </div>
            ))}
          </div>
        </Section>

        {/* Agents */}
        <Section title="The agents" subtitle="Four specialists coordinated by a supervisor">
          <div style={{ display: "grid", gap: 16 }}>
            {AGENTS.map((a) => (
              <div key={a.name} style={{ padding: "24px", borderRadius: 16, background: "var(--bg-surface)", border: "1.5px solid var(--border)", boxShadow: "var(--shadow-sm)", display: "grid", gridTemplateColumns: "auto 1fr auto", gap: 20, alignItems: "start" }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: a.bg, border: `1.5px solid ${a.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: a.color, fontSize: 20, flexShrink: 0 }}>{a.icon}</div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--text-primary)" }}>{a.name}</span>
                    <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", padding: "2px 7px", borderRadius: 99, background: a.bg, border: `1px solid ${a.border}`, color: a.color }}>{a.role}</span>
                  </div>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: "0 0 10px", lineHeight: 1.65 }}>{a.desc}</p>
                  <div style={{ fontSize: 11, color: "var(--text-tertiary)", fontStyle: "italic", padding: "8px 10px", borderRadius: 8, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                    "{a.prompt}"
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5, flexShrink: 0 }}>
                  {a.tools.map((t) => (
                    <span key={t} style={{ fontSize: 11, fontFamily: "var(--font-mono)", padding: "3px 8px", borderRadius: 6, background: "var(--bg-subtle)", border: "1px solid var(--border)", color: t.includes("⚠") ? "var(--warning)" : "var(--text-secondary)", whiteSpace: "nowrap" }}>{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, fontSize: 12, color: "var(--text-tertiary)", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 13 }}>⚠</span> Tools marked require human approval before execution
          </div>
        </Section>

        {/* Tech stack */}
        <Section title="Technology stack" subtitle="Every tool chosen intentionally">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 14 }}>
            {TECH.map((t) => (
              <div key={t.name} style={{ padding: "20px 22px", borderRadius: 14, background: "var(--bg-surface)", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--text-primary)" }}>{t.name}</span>
                  <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", padding: "2px 7px", borderRadius: 99, background: `${t.color}18`, border: `1px solid ${t.color}40`, color: t.color }}>{t.badge}</span>
                </div>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: "0 0 10px", lineHeight: 1.65 }}>{t.desc}</p>
                <div style={{ fontSize: 12, color: "var(--text-tertiary)", paddingTop: 10, borderTop: "1px solid var(--border)", lineHeight: 1.6 }}>
                  <span style={{ fontWeight: 600, color: "var(--text-secondary)" }}>Why: </span>{t.why}
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Human in the loop */}
        <Section title="Human-in-the-loop" subtitle="Approval gate for write actions">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ padding: "24px", borderRadius: 14, background: "var(--bg-surface)", border: "1px solid var(--border)" }}>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 15, marginBottom: 10, color: "var(--text-primary)" }}>Why it matters</div>
              <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7, margin: 0 }}>
                Agents should never take irreversible actions without human consent. Before any write-action tool executes — sending an email or creating a calendar event — the graph suspends, emits an <code style={{ fontFamily: "var(--font-mono)", fontSize: 11 }}>approval_needed</code> SSE event, and waits. The UI renders Approve / Reject buttons. Only after the human decides does the graph continue.
              </p>
            </div>
            <div style={{ padding: "24px", borderRadius: 14, background: "var(--bg-surface)", border: "1px solid var(--border)" }}>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 15, marginBottom: 10, color: "var(--text-primary)" }}>How it works technically</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13, color: "var(--text-secondary)" }}>
                {[
                  ["1", "Agent calls a tool in APPROVAL_REQUIRED_TOOLS"],
                  ["2", "Graph returns early with pendingApproval state"],
                  ["3", "SSE event: approval_needed → client shows dialog"],
                  ["4", "User clicks Approve — client sends decision back via POST"],
                  ["5", "Graph resumes with approved decision, executes tool"],
                ].map(([n, step]) => (
                  <div key={n} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--accent)", fontWeight: 700, minWidth: 16, marginTop: 1 }}>{n}.</span>
                    <span style={{ lineHeight: 1.6 }}>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* SSE streaming */}
        <Section title="Streaming protocol" subtitle="Server-sent events keep the UI live">
          <div style={{ padding: "24px", borderRadius: 14, background: "var(--bg-elevated)", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
              {[
                { event: "agent_start", color: "#7C3AED", desc: "A new agent node begins execution" },
                { event: "agent_step", color: "#0891B2", desc: "Each reasoning/tool step in real-time" },
                { event: "approval_needed", color: "#D97706", desc: "Execution paused — user decision needed" },
                { event: "text_delta", color: "#059669", desc: "Final answer streaming word-by-word" },
                { event: "final_answer", color: "#2563EB", desc: "Complete response + full step trace" },
                { event: "error", color: "#EF4444", desc: "Any agent or API error with context" },
                { event: "done", color: "#6B7280", desc: "Stream closed, connection released" },
              ].map((e) => (
                <div key={e.event} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: e.color, flexShrink: 0, marginTop: 4 }} />
                  <div>
                    <code style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: e.color, fontWeight: 500 }}>{e.event}</code>
                    <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 2, lineHeight: 1.5 }}>{e.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* CTA */}
        <div style={{ textAlign: "center", marginTop: 64, padding: "48px", borderRadius: 20, background: "var(--bg-surface)", border: "1px solid var(--border)", boxShadow: "var(--shadow-lg)" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 28, color: "var(--text-primary)", margin: "0 0 10px", letterSpacing: "-0.03em" }}>
            Try it yourself
          </h2>
          <p style={{ fontSize: 15, color: "var(--text-secondary)", margin: "0 0 24px", lineHeight: 1.6 }}>
            Ask a research question, draft an email, or schedule a meeting — watch the agents collaborate in real-time.
          </p>
          <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 24px", borderRadius: 12, background: "var(--accent)", color: "#fff", textDecoration: "none", fontWeight: 700, fontSize: 14, fontFamily: "var(--font-body)", boxShadow: "0 4px 14px rgba(37,99,235,0.3)", transition: "opacity 0.15s" }}>
            Open NEXUS →
          </Link>
        </div>
      </div>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 64 }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 24, color: "var(--text-primary)", margin: "0 0 4px", letterSpacing: "-0.02em" }}>{title}</h2>
        <p style={{ fontSize: 14, color: "var(--text-tertiary)", margin: 0 }}>{subtitle}</p>
      </div>
      {children}
    </section>
  );
}
