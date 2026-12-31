import {
  CohereError,
  cohereChat,
  cohereRerank,
  DEFAULT_CHAT_MODEL,
  DEFAULT_RERANK_MODEL,
  type ChatDocument,
  type ChatMessage,
  type Fetch,
} from "./cohere";

export interface Env {
  COHERE_API_KEY?: string;
  COHERE_CHAT_MODEL?: string;
  COHERE_RERANK_MODEL?: string;
  /** Comma-separated origins allowed to call the API from a browser on another domain. */
  ALLOWED_ORIGINS?: string;
}

export const LIMITS = {
  messages: 12,
  messageChars: 1000,
  documents: 40,
  titleChars: 120,
  snippetChars: 600,
  queryChars: 300,
  rerankDocuments: 100,
  items: 12,
  itemChars: 120,
  requestsPerMinute: 20,
};

const HELPER_PROMPT = `You are the helper inside FoodLoop, a community food-rescue app in Halifax, Nova Scotia.
Donors post surplus food; recipients reserve and collect it; partner food banks, fridges and shelters take donations.
Answer in two to four short sentences, in plain friendly language.
Use the provided documents for any fact about listings, places, times or amounts, and don't invent listings.
For food safety, follow standard guidance: chilled food at 4 °C or colder, frozen at -18 °C or colder, and no more than 2 hours in the 4–60 °C danger zone. When unsure, say to leave it out.
If a question isn't about food, food rescue or using FoodLoop, say briefly that you can only help with FoodLoop.`;

const RECIPE_PROMPT = `You suggest simple recipes for a community kitchen using rescued food.
Reply with JSON only, shaped as {"recipes":[{"title":string,"uses":string[],"steps":string[],"minutes":number}]}.
Give exactly 3 recipes. Each uses the main ingredient, has 3 to 5 short steps, and only assumes common pantry staples beyond the listed items.`;

class BadRequest extends Error {}

// ---- validation -----------------------------------------------------------

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function text(value: unknown, field: string, max: number): string {
  if (typeof value !== "string" || !value.trim()) throw new BadRequest(`${field} must be a non-empty string.`);
  if (value.length > max) throw new BadRequest(`${field} must be ${max} characters or fewer.`);
  return value.trim();
}

function list(value: unknown, field: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length === 0) throw new BadRequest(`${field} must be a non-empty list.`);
  if (value.length > max) throw new BadRequest(`${field} can have at most ${max} entries.`);
  return value;
}

export function parseChat(body: unknown): { messages: ChatMessage[]; documents: ChatDocument[] } {
  if (!isRecord(body)) throw new BadRequest("Body must be a JSON object.");
  const messages = list(body.messages, "messages", LIMITS.messages).map((m, i) => {
    if (!isRecord(m) || (m.role !== "user" && m.role !== "assistant")) throw new BadRequest(`messages[${i}].role must be user or assistant.`);
    return { role: m.role, content: text(m.content, `messages[${i}].content`, LIMITS.messageChars) } as ChatMessage;
  });
  if (messages[messages.length - 1].role !== "user") throw new BadRequest("The last message must be from the user.");
  if (body.documents !== undefined && !Array.isArray(body.documents)) throw new BadRequest("documents must be a list.");
  const rawDocuments = (body.documents ?? []) as unknown[];
  if (rawDocuments.length > LIMITS.documents) throw new BadRequest(`documents can have at most ${LIMITS.documents} entries.`);
  const documents = rawDocuments.map((d, i) => {
      if (!isRecord(d) || !isRecord(d.data)) throw new BadRequest(`documents[${i}] must have an id and data.`);
      return {
        id: text(d.id, `documents[${i}].id`, 80),
        data: { title: text(d.data.title, `documents[${i}].title`, LIMITS.titleChars), snippet: text(d.data.snippet, `documents[${i}].snippet`, LIMITS.snippetChars) },
      };
    });
  return { messages, documents };
}

export function parseRerank(body: unknown): { query: string; documents: string[]; topN: number } {
  if (!isRecord(body)) throw new BadRequest("Body must be a JSON object.");
  const query = text(body.query, "query", LIMITS.queryChars);
  const documents = list(body.documents, "documents", LIMITS.rerankDocuments).map((d, i) => text(d, `documents[${i}]`, LIMITS.snippetChars));
  const topN = typeof body.topN === "number" && Number.isInteger(body.topN) && body.topN > 0 ? Math.min(body.topN, documents.length) : documents.length;
  return { query, documents, topN };
}

export function parseRecipes(body: unknown): { main: string; others: string[] } {
  if (!isRecord(body)) throw new BadRequest("Body must be a JSON object.");
  const main = text(body.main, "main", LIMITS.itemChars);
  const others = (Array.isArray(body.others) ? body.others : []).slice(0, LIMITS.items).map((o, i) => text(o, `others[${i}]`, LIMITS.itemChars));
  return { main, others };
}

export interface Recipe {
  title: string;
  uses: string[];
  steps: string[];
  minutes: number;
}

/** Accept only well-formed recipes from the model; drop anything else. */
export function readRecipes(raw: string): Recipe[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.recipes)) return [];
  return parsed.recipes
    .filter(isRecord)
    .map((r) => ({
      title: typeof r.title === "string" ? r.title.slice(0, 80) : "",
      uses: Array.isArray(r.uses) ? r.uses.filter((u): u is string => typeof u === "string").slice(0, 8) : [],
      steps: Array.isArray(r.steps) ? r.steps.filter((s): s is string => typeof s === "string").slice(0, 6) : [],
      minutes: typeof r.minutes === "number" && r.minutes > 0 && r.minutes < 600 ? Math.round(r.minutes) : 0,
    }))
    .filter((r) => r.title && r.steps.length > 0)
    .slice(0, 3);
}

// ---- rate limiting ---------------------------------------------------------

/** A small per-client fixed-window limiter. Good enough to stop a demo key being drained. */
export function createRateLimiter(perMinute: number, now: () => number = Date.now) {
  const windows = new Map<string, { start: number; count: number }>();
  return (client: string): boolean => {
    const t = now();
    const w = windows.get(client);
    if (!w || t - w.start >= 60_000) {
      windows.set(client, { start: t, count: 1 });
      if (windows.size > 5000) windows.clear();
      return true;
    }
    w.count += 1;
    return w.count <= perMinute;
  };
}

// ---- HTTP ------------------------------------------------------------------

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("Origin");
  const allowed = (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body: unknown, status: number, extra: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });
}

export interface HandlerOptions {
  fetch?: Fetch;
  rateLimit?: (client: string) => boolean;
}

const defaultLimiter = createRateLimiter(LIMITS.requestsPerMinute);

/**
 * Handles /status, /chat, /rerank and /recipes at the end of any path, so it
 * can be mounted at /api/ai in dev or at the root of a Worker.
 */
export async function handle(request: Request, env: Env, options: HandlerOptions = {}): Promise<Response> {
  const fetchImpl = options.fetch ?? fetch;
  const limiter = options.rateLimit ?? defaultLimiter;
  const cors = corsHeaders(request, env);
  const route = new URL(request.url).pathname.replace(/\/+$/, "").split("/").pop() ?? "";
  const key = env.COHERE_API_KEY?.trim();

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  if (route === "status" && request.method === "GET") {
    return json({ enabled: Boolean(key), provider: "cohere" }, 200, cors);
  }

  if (!["chat", "rerank", "recipes"].includes(route)) return json({ error: "Not found." }, 404, cors);
  if (request.method !== "POST") return json({ error: "Use POST." }, 405, cors);
  if (!key) return json({ error: "AI features are not configured on this server." }, 503, cors);

  const client = request.headers.get("CF-Connecting-IP") ?? request.headers.get("X-Forwarded-For")?.split(",")[0].trim() ?? "local";
  if (!limiter(client)) return json({ error: "Too many requests. Try again in a minute." }, 429, { ...cors, "Retry-After": "60" });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Body must be valid JSON." }, 400, cors);
  }

  const chatModel = env.COHERE_CHAT_MODEL || DEFAULT_CHAT_MODEL;
  try {
    if (route === "chat") {
      const { messages, documents } = parseChat(body);
      const result = await cohereChat(fetchImpl, key, {
        model: chatModel,
        messages: [{ role: "system", content: HELPER_PROMPT }, ...messages],
        documents,
      });
      return json(result, 200, cors);
    }
    if (route === "rerank") {
      const { query, documents, topN } = parseRerank(body);
      const results = await cohereRerank(fetchImpl, key, { model: env.COHERE_RERANK_MODEL || DEFAULT_RERANK_MODEL, query, documents, topN });
      return json({ results }, 200, cors);
    }
    const { main, others } = parseRecipes(body);
    const prompt = `Main ingredient: ${main}.${others.length ? ` Also available nearby: ${others.join("; ")}.` : ""} Suggest 3 recipes as JSON.`;
    const { text: raw } = await cohereChat(fetchImpl, key, {
      model: chatModel,
      messages: [
        { role: "system", content: RECIPE_PROMPT },
        { role: "user", content: prompt },
      ],
      json: true,
      maxTokens: 900,
    });
    const recipes = readRecipes(raw);
    if (recipes.length === 0) return json({ error: "The model didn't return usable recipes. Try again." }, 502, cors);
    return json({ recipes }, 200, cors);
  } catch (err) {
    if (err instanceof BadRequest) return json({ error: err.message }, 400, cors);
    const status = err instanceof CohereError && err.status === 429 ? 429 : 502;
    if (status === 429) return json({ error: "The AI service is busy. Try again shortly." }, 429, cors);
    // Say why without leaking anything secret, so the owner can fix the setup.
    const reason = err instanceof CohereError ? `Cohere ${err.status}` : "Cohere unreachable";
    console.error(`FoodLoop AI proxy: ${route} failed (${reason})`);
    return json({ error: `The AI service couldn't answer right now (${reason}).` }, 502, cors);
  }
}
