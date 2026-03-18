// src/app/api/chat/route.ts
import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { runGraph, createInitialState } from "@/lib/graph/supervisor-graph";
import type { AgentStep, StreamEvent, ApprovalRequest } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      message,
      conversationId,
      sessionId,
      approvalResponse,
      pendingApprovalContext, // sent back by client on resume
    } = body;

    if (!message && !approvalResponse) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const resolvedSessionId    = sessionId    || uuidv4();
    const resolvedConversationId = conversationId || uuidv4();

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        let closed = false;

        function safeClose() {
          if (!closed) { closed = true; controller.close(); }
        }
        function sendEvent(event: StreamEvent) {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
          } catch { closed = true; }
        }

        try {
          sendEvent({
            type: "agent_start",
            data: { sessionId: resolvedSessionId, conversationId: resolvedConversationId },
            timestamp: Date.now(),
          });

          const initialState = createInitialState(message || "", resolvedSessionId);
          const agentSteps: AgentStep[] = [];

          const finalState = await runGraph(initialState, {
            onStep: (step: AgentStep) => {
              agentSteps.push(step);
              sendEvent({ type: "agent_step", data: { step }, timestamp: Date.now() });
            },
            onStateChange: (update) => {
              if (update.currentAgent) {
                sendEvent({ type: "agent_start", data: { agentType: update.currentAgent }, timestamp: Date.now() });
              }
            },
            approvalResponse,
            // Pass the stored approval context back so the graph can resume correctly
            pendingApprovalContext: pendingApprovalContext as ApprovalRequest | undefined,
          });

          // ── APPROVAL PAUSE ────────────────────────────────────────────────
          if (finalState.pendingApproval) {
            sendEvent({ type: "approval_needed", data: { request: finalState.pendingApproval }, timestamp: Date.now() });
            sendEvent({ type: "paused", data: {}, timestamp: Date.now() });
            sendEvent({ type: "done",   data: {}, timestamp: Date.now() });
            safeClose();
            return;
          }

          // ── NORMAL COMPLETION ─────────────────────────────────────────────
          if (finalState.finalAnswer) {
            const words = finalState.finalAnswer.split(" ");
            let accumulated = "";
            for (const word of words) {
              accumulated += (accumulated ? " " : "") + word;
              sendEvent({
                type: "text_delta",
                data: { delta: (accumulated.length > word.length ? " " : "") + word, accumulated },
                timestamp: Date.now(),
              });
              await new Promise((r) => setTimeout(r, 18));
            }
          }

          sendEvent({
            type: "final_answer",
            data: {
              answer: finalState.finalAnswer || "",
              agentSteps: finalState.agentSteps,
              sessionId: resolvedSessionId,
              conversationId: resolvedConversationId,
            },
            timestamp: Date.now(),
          });

          persistConversation({
            conversationId: resolvedConversationId,
            userMessage: message || "",
            assistantMessage: finalState.finalAnswer || "",
            agentSteps: finalState.agentSteps,
            sessionId: resolvedSessionId,
          }).catch(console.error);

        } catch (error) {
          console.error("Graph error:", error);
          sendEvent({
            type: "error",
            data: { message: error instanceof Error ? error.message : "Unexpected error" },
            timestamp: Date.now(),
          });
        } finally {
          sendEvent({ type: "done", data: {}, timestamp: Date.now() });
          safeClose();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("API route error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function persistConversation(params: {
  conversationId: string; userMessage: string;
  assistantMessage: string; agentSteps: AgentStep[]; sessionId: string;
}) {
  try {
    const { prisma } = await import("@/lib/utils/prisma");
    await prisma.conversation.upsert({
      where: { id: params.conversationId },
      create: {
        id: params.conversationId,
        title: params.userMessage.slice(0, 50) + (params.userMessage.length > 50 ? "…" : ""),
      },
      update: { updatedAt: new Date() },
    });
    await prisma.message.create({
      data: { conversationId: params.conversationId, role: "USER", content: params.userMessage },
    });
    await prisma.message.create({
      data: {
        conversationId: params.conversationId, role: "ASSISTANT",
        content: params.assistantMessage,
        agentSteps: JSON.parse(JSON.stringify(params.agentSteps)),
        metadata: { sessionId: params.sessionId },
      },
    });
  } catch (e) {
    console.warn("DB persistence skipped:", e);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");
  if (!conversationId) return NextResponse.json({ conversations: [] });
  try {
    const { prisma } = await import("@/lib/utils/prisma");
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    return NextResponse.json({ conversation });
  } catch {
    return NextResponse.json({ conversation: null });
  }
}
