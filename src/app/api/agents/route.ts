// src/app/api/agents/route.ts
/**
 * Agents status endpoint — returns real-time agent configuration
 * and available tool definitions for the frontend.
 */
import { NextResponse } from "next/server";
import { AGENT_CONFIGS } from "@/lib/agents/config";
import { ALL_TOOLS, APPROVAL_REQUIRED_TOOLS, TOOL_TO_AGENT } from "@/lib/tools";

export async function GET() {
  const toolDefinitions = ALL_TOOLS.map((tool) => ({
    name: tool.name,
    description: tool.description,
    agentType: TOOL_TO_AGENT[tool.name] || "unknown",
    requiresApproval: APPROVAL_REQUIRED_TOOLS.includes(tool.name),
  }));

  return NextResponse.json({
    agents: Object.values(AGENT_CONFIGS),
    tools: toolDefinitions,
    model: "llama-3.3-70b-versatile",
    provider: "groq",
  });
}
