// src/lib/tools/index.ts
// Re-exports for backwards compatibility.
// The real implementations live in groq-tools.ts.

export {
  GROQ_TOOLS_BY_AGENT,
  webSearchHandler,
  wikipediaSearchHandler,
  newsSearchHandler,
  draftEmailHandler,
  formatDocumentHandler,
  calculateHandler,
  unitConvertHandler,
  statisticsHandler,
  getCalendarHandler,
  createEventHandler,
  checkAvailabilityHandler,
} from "./groq-tools";

// Tools that require human approval before execution
export const APPROVAL_REQUIRED_TOOLS = ["draft_email", "create_event"];

// Map tool name → agent type (used by API route + agent panel)
export const TOOL_TO_AGENT: Record<string, string> = {
  web_search: "researcher",
  wikipedia_search: "researcher",
  news_search: "researcher",
  draft_email: "writer",
  format_document: "writer",
  calculate: "calculator",
  unit_convert: "calculator",
  statistics: "calculator",
  get_calendar: "scheduler",
  create_event: "scheduler",
  check_availability: "scheduler",
};
