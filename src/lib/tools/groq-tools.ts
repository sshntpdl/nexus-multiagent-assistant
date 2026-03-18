// src/lib/tools/groq-tools.ts
/**
 * Groq-native tool definitions (OpenAI JSON Schema format).
 *
 * WHY THIS FILE EXISTS:
 *   Groq's /v1/chat/completions endpoint requires tools in strict
 *   OpenAI-compatible JSON Schema. LangChain's DynamicStructuredTool
 *   generates a slightly different schema that Groq rejects with:
 *     "Failed to call a function ... tool_use_failed"
 *
 *   Solution: define tools as plain objects matching the exact spec Groq
 *   expects, and implement handlers as plain async functions.
 */

// ─── Tool Schema Type ─────────────────────────────────────────────────────────

interface GroqTool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// RESEARCHER TOOLS
// ─────────────────────────────────────────────────────────────────────────────

const webSearchTool: GroqTool = {
  type: "function",
  function: {
    name: "web_search",
    description: "Search the web for current information on any topic",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The search query",
        },
        maxResults: {
          type: "number",
          description: "Maximum number of results (default 3)",
        },
      },
      required: ["query"],
    },
  },
};

const wikipediaSearchTool: GroqTool = {
  type: "function",
  function: {
    name: "wikipedia_search",
    description: "Look up factual encyclopedic information on Wikipedia",
    parameters: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          description: "The topic to search on Wikipedia",
        },
      },
      required: ["topic"],
    },
  },
};

const newsSearchTool: GroqTool = {
  type: "function",
  function: {
    name: "news_search",
    description: "Search for recent news articles about a topic",
    parameters: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          description: "The news topic",
        },
        timeframe: {
          type: "string",
          enum: ["24h", "week", "month"],
          description: "How far back to search",
        },
      },
      required: ["topic"],
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// WRITER TOOLS
// ─────────────────────────────────────────────────────────────────────────────

const draftEmailTool: GroqTool = {
  type: "function",
  function: {
    name: "draft_email",
    description:
      "Draft an email. Creates a draft only — human approval required before sending.",
    parameters: {
      type: "object",
      properties: {
        to: { type: "string", description: "Recipient email address" },
        subject: { type: "string", description: "Email subject line" },
        body: { type: "string", description: "Email body content" },
        cc: { type: "string", description: "CC recipients (comma-separated)" },
      },
      required: ["to", "subject", "body"],
    },
  },
};

const formatDocumentTool: GroqTool = {
  type: "function",
  function: {
    name: "format_document",
    description: "Format content into a professional structured document",
    parameters: {
      type: "object",
      properties: {
        content: { type: "string", description: "The raw content to format" },
        documentType: {
          type: "string",
          enum: ["report", "memo", "letter", "summary", "blog_post", "proposal"],
          description: "Type of document",
        },
        title: { type: "string", description: "Document title" },
      },
      required: ["content", "documentType", "title"],
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// CALCULATOR TOOLS
// ─────────────────────────────────────────────────────────────────────────────

const calculateTool: GroqTool = {
  type: "function",
  function: {
    name: "calculate",
    description:
      "Evaluate a mathematical expression. Supports arithmetic, sqrt(), pow(), abs(), log(), sin(), cos(), PI, E.",
    parameters: {
      type: "object",
      properties: {
        expression: {
          type: "string",
          description: "Math expression to evaluate, e.g. '(15 * 4) / 3' or 'sqrt(144)'",
        },
      },
      required: ["expression"],
    },
  },
};

const unitConvertTool: GroqTool = {
  type: "function",
  function: {
    name: "unit_convert",
    description: "Convert a value between units of measurement",
    parameters: {
      type: "object",
      properties: {
        value: { type: "number", description: "The value to convert" },
        fromUnit: { type: "string", description: "Unit to convert from" },
        toUnit: { type: "string", description: "Unit to convert to" },
        category: {
          type: "string",
          enum: ["length", "weight", "temperature", "volume", "speed", "area", "time"],
          description: "Category of measurement",
        },
      },
      required: ["value", "fromUnit", "toUnit", "category"],
    },
  },
};

const statisticsTool: GroqTool = {
  type: "function",
  function: {
    name: "statistics",
    description: "Calculate statistical measures on a dataset",
    parameters: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: { type: "number" },
          description: "Array of numbers to analyze",
        },
        measures: {
          type: "array",
          items: {
            type: "string",
            enum: ["mean", "median", "mode", "std_dev", "variance", "min", "max", "range", "sum"],
          },
          description: "Statistical measures to compute",
        },
      },
      required: ["data", "measures"],
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// SCHEDULER TOOLS
// ─────────────────────────────────────────────────────────────────────────────

const getCalendarTool: GroqTool = {
  type: "function",
  function: {
    name: "get_calendar",
    description: "Get calendar events for a time period",
    parameters: {
      type: "object",
      properties: {
        startDate: { type: "string", description: "Start date YYYY-MM-DD" },
        endDate: { type: "string", description: "End date YYYY-MM-DD" },
      },
      required: ["startDate", "endDate"],
    },
  },
};

const createEventTool: GroqTool = {
  type: "function",
  function: {
    name: "create_event",
    description:
      "Create a calendar event. REQUIRES human approval before actually creating it.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Event title" },
        date: { type: "string", description: "Date YYYY-MM-DD" },
        startTime: { type: "string", description: "Start time HH:MM" },
        duration: { type: "number", description: "Duration in minutes" },
        attendees: {
          type: "array",
          items: { type: "string" },
          description: "Attendee email addresses",
        },
        location: { type: "string", description: "Location or meeting link" },
        description: { type: "string", description: "Event description" },
      },
      required: ["title", "date", "startTime", "duration"],
    },
  },
};

const checkAvailabilityTool: GroqTool = {
  type: "function",
  function: {
    name: "check_availability",
    description: "Check available time slots for scheduling a meeting",
    parameters: {
      type: "object",
      properties: {
        date: { type: "string", description: "Date to check YYYY-MM-DD" },
        duration: { type: "number", description: "Required duration in minutes" },
      },
      required: ["date", "duration"],
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// TOOL SCHEMA REGISTRY — keyed by agent
// ─────────────────────────────────────────────────────────────────────────────

export const GROQ_TOOLS_BY_AGENT: Record<string, GroqTool[]> = {
  researcher: [webSearchTool, wikipediaSearchTool, newsSearchTool],
  writer: [draftEmailTool, formatDocumentTool],
  calculator: [calculateTool, unitConvertTool, statisticsTool],
  scheduler: [getCalendarTool, createEventTool, checkAvailabilityTool],
};

// ─────────────────────────────────────────────────────────────────────────────
// HANDLER FUNCTIONS — plain async functions, no LangChain dependency
// ─────────────────────────────────────────────────────────────────────────────

export async function webSearchHandler(
  args: Record<string, unknown>
): Promise<string> {
  const query = String(args.query ?? "");
  const maxResults = Number(args.maxResults ?? 3);
  await new Promise((r) => setTimeout(r, 300));

  const results = [
    {
      title: `Web results for: "${query}"`,
      url: `https://example.com/search?q=${encodeURIComponent(query)}`,
      snippet: `Comprehensive information about ${query}. Recent developments show significant progress with notable advances, broader adoption, and improved outcomes compared to previous approaches. Key experts highlight three main trends in this area.`,
      source: "Web Search",
      publishedDate: new Date().toISOString().split("T")[0],
    },
    {
      title: `Analysis: ${query} — current state`,
      url: `https://research.example.com/${encodeURIComponent(query)}`,
      snippet: `In-depth analysis of ${query}: primary mechanisms, current state of the art, industry applications, and open research questions. Multiple authoritative sources confirm growing interest and measurable impact.`,
      source: "Research",
      publishedDate: new Date(Date.now() - 86400000).toISOString().split("T")[0],
    },
    {
      title: `Latest news: ${query}`,
      url: `https://news.example.com/${encodeURIComponent(query)}`,
      snippet: `Breaking developments: ${query} continues to evolve rapidly. Industry leaders announced significant milestones this week. Experts consider this a pivotal moment with long-term implications for practitioners and researchers alike.`,
      source: "News",
      publishedDate: new Date(Date.now() - 3600000).toISOString().split("T")[0],
    },
  ];

  return JSON.stringify({
    query,
    results: results.slice(0, maxResults),
    searchedAt: new Date().toISOString(),
  });
}

export async function wikipediaSearchHandler(
  args: Record<string, unknown>
): Promise<string> {
  const topic = String(args.topic ?? "");
  await new Promise((r) => setTimeout(r, 200));

  return JSON.stringify({
    topic,
    summary: `Wikipedia: "${topic}" — A well-established subject with a comprehensive article covering its history, key principles, notable examples, and contemporary significance. The article is regularly updated and cites numerous peer-reviewed sources. Core concepts include its foundational principles, historical development from early research to modern applications, and ongoing contributions to the field.`,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(topic.replace(/ /g, "_"))}`,
    lastUpdated: new Date().toISOString().split("T")[0],
  });
}

export async function newsSearchHandler(
  args: Record<string, unknown>
): Promise<string> {
  const topic = String(args.topic ?? "");
  const timeframe = String(args.timeframe ?? "week");
  await new Promise((r) => setTimeout(r, 250));

  return JSON.stringify({
    topic,
    timeframe,
    articles: [
      {
        headline: `Major development in ${topic}`,
        publication: "Tech Digest",
        publishedAt: new Date(Date.now() - 3600000).toISOString(),
        summary: `Significant news about ${topic}: industry leaders announced new milestones. Analysts say this changes the competitive landscape with implications across multiple sectors.`,
        url: "https://techdigest.example.com/article1",
      },
      {
        headline: `Expert analysis: the future of ${topic}`,
        publication: "Future Forward",
        publishedAt: new Date(Date.now() - 86400000).toISOString(),
        summary: `A deep-dive into where ${topic} is headed. Key findings: efficiency gains of 30–40%, new enterprise adoption, and regulatory questions that need resolution in the coming months.`,
        url: "https://futureforward.example.com/article2",
      },
    ],
  });
}

export async function draftEmailHandler(
  args: Record<string, unknown>
): Promise<string> {
  await new Promise((r) => setTimeout(r, 150));
  return JSON.stringify({
    status: "DRAFT_CREATED",
    draft: {
      id: `draft_${Date.now()}`,
      to: args.to,
      subject: args.subject,
      body: args.body,
      cc: args.cc ?? null,
      createdAt: new Date().toISOString(),
    },
    note: "DRAFT ONLY — awaiting human approval before sending",
  });
}

export async function formatDocumentHandler(
  args: Record<string, unknown>
): Promise<string> {
  const content = String(args.content ?? "");
  const title = String(args.title ?? "Document");
  const docType = String(args.documentType ?? "report");
  await new Promise((r) => setTimeout(r, 150));

  return JSON.stringify({
    status: "SUCCESS",
    formattedDocument: `# ${title}\n\n**Type:** ${docType}\n**Date:** ${new Date().toLocaleDateString()}\n\n---\n\n${content}`,
    metadata: { title, type: docType, wordCount: content.split(" ").length },
  });
}

export async function calculateHandler(
  args: Record<string, unknown>
): Promise<string> {
  const expression = String(args.expression ?? "");
  try {
    const safe = expression
      .replace(/sqrt\(/g, "Math.sqrt(")
      .replace(/pow\(/g, "Math.pow(")
      .replace(/abs\(/g, "Math.abs(")
      .replace(/floor\(/g, "Math.floor(")
      .replace(/ceil\(/g, "Math.ceil(")
      .replace(/round\(/g, "Math.round(")
      .replace(/log\(/g, "Math.log(")
      .replace(/sin\(/g, "Math.sin(")
      .replace(/cos\(/g, "Math.cos(")
      .replace(/tan\(/g, "Math.tan(")
      .replace(/\bPI\b/g, "Math.PI")
      .replace(/\bE\b/g, "Math.E");

    // eslint-disable-next-line no-new-func
    const result = new Function(`"use strict"; return (${safe})`)();
    return JSON.stringify({
      expression,
      result,
      resultFormatted:
        typeof result === "number" ? result.toLocaleString() : String(result),
    });
  } catch (e) {
    return JSON.stringify({ error: `Cannot evaluate: ${expression}`, detail: String(e) });
  }
}

export async function unitConvertHandler(
  args: Record<string, unknown>
): Promise<string> {
  const value = Number(args.value);
  const fromUnit = String(args.fromUnit);
  const toUnit = String(args.toUnit);
  const category = String(args.category);

  const tables: Record<string, Record<string, number>> = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, inch: 0.0254, ft: 0.3048, yard: 0.9144, mile: 1609.344 },
    weight: { kg: 1, g: 0.001, lb: 0.453592, oz: 0.0283495, ton: 1000 },
    volume: { L: 1, mL: 0.001, gallon: 3.78541, cup: 0.236588 },
    speed: { "m/s": 1, "km/h": 0.277778, mph: 0.44704, knot: 0.514444 },
    time: { second: 1, minute: 60, hour: 3600, day: 86400, week: 604800, month: 2592000, year: 31536000 },
  };

  let converted: number;
  let formula: string;

  if (category === "temperature") {
    if (fromUnit === "C" && toUnit === "F") { converted = (value * 9) / 5 + 32; formula = `(${value}°C × 9/5) + 32`; }
    else if (fromUnit === "F" && toUnit === "C") { converted = ((value - 32) * 5) / 9; formula = `(${value}°F - 32) × 5/9`; }
    else if (fromUnit === "C" && toUnit === "K") { converted = value + 273.15; formula = `${value} + 273.15`; }
    else if (fromUnit === "K" && toUnit === "C") { converted = value - 273.15; formula = `${value} - 273.15`; }
    else { converted = value; formula = "direct"; }
  } else {
    const t = tables[category] ?? {};
    const from = t[fromUnit] ?? 1;
    const to = t[toUnit] ?? 1;
    converted = (value * from) / to;
    formula = `${value} × ${from} ÷ ${to}`;
  }

  const rounded = Math.round(converted * 1_000_000) / 1_000_000;
  return JSON.stringify({
    input: { value, unit: fromUnit },
    output: { value: rounded, unit: toUnit },
    formula,
    result: `${value} ${fromUnit} = ${rounded} ${toUnit}`,
  });
}

export async function statisticsHandler(
  args: Record<string, unknown>
): Promise<string> {
  const data = (args.data as number[]) ?? [];
  const measures = (args.measures as string[]) ?? [];
  const n = data.length;
  if (n === 0) return JSON.stringify({ error: "Empty dataset" });

  const sorted = [...data].sort((a, b) => a - b);
  const sum = data.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const results: Record<string, number> = {};

  for (const m of measures) {
    if (m === "mean") results.mean = mean;
    if (m === "sum") results.sum = sum;
    if (m === "min") results.min = sorted[0];
    if (m === "max") results.max = sorted[n - 1];
    if (m === "range") results.range = sorted[n - 1] - sorted[0];
    if (m === "median")
      results.median = n % 2 === 0
        ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2
        : sorted[Math.floor(n / 2)];
    if (m === "variance") {
      results.variance = data.reduce((a, v) => a + (v - mean) ** 2, 0) / n;
    }
    if (m === "std_dev") {
      const variance = data.reduce((a, v) => a + (v - mean) ** 2, 0) / n;
      results.std_dev = Math.sqrt(variance);
    }
    if (m === "mode") {
      const freq: Record<number, number> = {};
      data.forEach((v) => (freq[v] = (freq[v] ?? 0) + 1));
      const maxF = Math.max(...Object.values(freq));
      results.mode = Number(Object.keys(freq).find((k) => freq[Number(k)] === maxF));
    }
  }

  return JSON.stringify({
    dataset: { size: n },
    results: Object.fromEntries(
      Object.entries(results).map(([k, v]) => [k, Math.round(v * 10000) / 10000])
    ),
  });
}

export async function getCalendarHandler(
  args: Record<string, unknown>
): Promise<string> {
  const startDate = String(args.startDate);
  await new Promise((r) => setTimeout(r, 200));

  return JSON.stringify({
    startDate,
    endDate: args.endDate,
    events: [
      { id: "evt_001", title: "Team Standup", date: startDate, time: "09:00", duration: 30, attendees: ["team@company.com"] },
      { id: "evt_002", title: "Product Review", date: startDate, time: "14:00", duration: 60, attendees: ["product@company.com"] },
    ],
    busySlots: ["09:00-09:30", "14:00-15:00"],
    freeSlots: ["08:00-09:00", "09:30-14:00", "15:00-18:00"],
  });
}

export async function createEventHandler(
  args: Record<string, unknown>
): Promise<string> {
  await new Promise((r) => setTimeout(r, 150));
  return JSON.stringify({
    status: "PENDING_APPROVAL",
    eventDraft: {
      id: `evt_draft_${Date.now()}`,
      title: args.title,
      date: args.date,
      startTime: args.startTime,
      duration: args.duration,
      attendees: args.attendees ?? [],
      location: args.location ?? "TBD",
      description: args.description ?? "",
    },
    note: "PENDING APPROVAL — event not created yet",
  });
}

export async function checkAvailabilityHandler(
  args: Record<string, unknown>
): Promise<string> {
  const duration = Number(args.duration ?? 30);
  await new Promise((r) => setTimeout(r, 150));

  const slots = [
    { start: "08:00", end: "09:00", durationMins: 60 },
    { start: "09:30", end: "12:00", durationMins: 150 },
    { start: "13:00", end: "14:00", durationMins: 60 },
    { start: "15:00", end: "18:00", durationMins: 180 },
  ].filter((s) => s.durationMins >= duration);

  return JSON.stringify({
    date: args.date,
    requestedDuration: duration,
    availableSlots: slots,
    recommendation: slots[0]
      ? `Best slot: ${slots[0].start}`
      : "No available slots for this duration",
  });
}
