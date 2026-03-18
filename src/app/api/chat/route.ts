// src/app/api/chat/route.ts
/**
 * Chat API Route - Streaming Endpoint
 *
 * Uses Vercel AI SDK's StreamingTextResponse with custom data streams
 * to push agent execution events to the client in real-time.
 *
 * Flow:
 * 1. Receive user message
 * 2. Create/update conversation in Prisma/Neon
 * 3. Run LangGraph supervisor graph
 * 4. Stream each agent step as it happens via SSE
 * 5. Stream final answer as text delta
 * 6. Persist final result to DB
 */

import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { runGraph, createInitialState } from "@/lib/graph/supervisor-graph";
import type { AgentStep, StreamEvent } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, conversationId, sessionId, approvalResponse } = body;

    if (!message && !approvalResponse) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const resolvedSessionId = sessionId || uuidv4();
    const resolvedConversationId = conversationId || uuidv4();

    // Create a ReadableStream to push events to the client
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();

        function sendEvent(event: StreamEvent) {
          const data = `data: ${JSON.stringify(event)}\n\n`;
          controller.enqueue(encoder.encode(data));
        }

        try {
          // Send session info first
          sendEvent({
            type: "agent_start",
            data: {
              sessionId: resolvedSessionId,
              conversationId: resolvedConversationId,
            },
            timestamp: Date.now(),
          });

          // Build initial graph state
          const initialState = createInitialState(message, resolvedSessionId);

          const agentSteps: AgentStep[] = [];

          // Run the LangGraph - onStep fires for each execution step
          const finalState = await runGraph(initialState, {
            onStep: (step: AgentStep) => {
              agentSteps.push(step);

              // Stream each step in real-time
              sendEvent({
                type: "agent_step",
                data: { step },
                timestamp: Date.now(),
              });
            },
            onStateChange: (stateUpdate) => {
              if (stateUpdate.currentAgent) {
                sendEvent({
                  type: "agent_start",
                  data: { agentType: stateUpdate.currentAgent },
                  timestamp: Date.now(),
                });
              }

              if (stateUpdate.pendingApproval) {
                sendEvent({
                  type: "approval_needed",
                  data: { request: stateUpdate.pendingApproval },
                  timestamp: Date.now(),
                });
              }
            },
            approvalResponse,
          });

          // Stream the final answer character by character for typewriter effect
          if (finalState.finalAnswer) {
            const words = finalState.finalAnswer.split(" ");
            let accumulated = "";

            for (const word of words) {
              accumulated += (accumulated ? " " : "") + word;
              sendEvent({
                type: "text_delta",
                data: {
                  delta: (accumulated.length > word.length ? " " : "") + word,
                  accumulated,
                },
                timestamp: Date.now(),
              });
              // Small delay for streaming effect
              await new Promise((r) => setTimeout(r, 20));
            }
          }

          // Send final completion event
          sendEvent({
            type: "final_answer",
            data: {
              answer: finalState.finalAnswer || "",
              agentSteps: finalState.agentSteps,
              sessionId: resolvedSessionId,
              conversationId: resolvedConversationId,
              error: finalState.error,
            },
            timestamp: Date.now(),
          });

          // Persist to database (fire and forget - don't block the stream)
          persistConversation({
            conversationId: resolvedConversationId,
            userMessage: message,
            assistantMessage: finalState.finalAnswer || "",
            agentSteps: finalState.agentSteps,
            sessionId: resolvedSessionId,
          }).catch(console.error);
        } catch (error) {
          console.error("Graph execution error:", error);
          sendEvent({
            type: "error",
            data: {
              message: error instanceof Error ? error.message : "An unexpected error occurred",
            },
            timestamp: Date.now(),
          });
        } finally {
          sendEvent({
            type: "done",
            data: {},
            timestamp: Date.now(),
          });
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("API Route error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ─── DB Persistence (async, non-blocking) ────────────────────────────────────

async function persistConversation(params: {
  conversationId: string;
  userMessage: string;
  assistantMessage: string;
  agentSteps: AgentStep[];
  sessionId: string;
}) {
  try {
    // Dynamic import to avoid issues if DB not configured
    const { prisma } = await import("@/lib/utils/prisma");

    // Upsert conversation
    await prisma.conversation.upsert({
      where: { id: params.conversationId },
      create: {
        id: params.conversationId,
        title:
          params.userMessage.slice(0, 50) +
          (params.userMessage.length > 50 ? "..." : ""),
      },
      update: {
        updatedAt: new Date(),
      },
    });

    // Create user message
    await prisma.message.create({
      data: {
        conversationId: params.conversationId,
        role: "USER",
        content: params.userMessage,
      },
    });

    // Create assistant message with agent steps
    await prisma.message.create({
      data: {
        conversationId: params.conversationId,
        role: "ASSISTANT",
        content: params.assistantMessage,
        agentSteps: JSON.parse(JSON.stringify(params.agentSteps)),
        metadata: { sessionId: params.sessionId },
      },
    });
  } catch (error) {
    // DB errors are non-fatal - log and continue
    console.warn("DB persistence skipped (DB may not be configured):", error);
  }
}

// ─── GET: Fetch conversation history ─────────────────────────────────────────

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");

  if (!conversationId) {
    return NextResponse.json({ conversations: [] });
  }

  try {
    const { prisma } = await import("@/lib/utils/prisma");

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return NextResponse.json({ conversation });
  } catch {
    return NextResponse.json({ conversation: null });
  }
}
