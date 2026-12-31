// Generated from server/ by npm run build:worker. Paste into the Cloudflare dashboard; see the README.

// server/cohere.ts
var COHERE_API = "https://api.cohere.com/v2";
var DEFAULT_CHAT_MODEL = "command-a-plus-05-2026";
var DEFAULT_RERANK_MODEL = "rerank-v5.0-fast";
var CohereError = class extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
};
async function post(fetchImpl, apiKey, path, body) {
  const res = await fetchImpl(`${COHERE_API}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Client-Name": "foodloop"
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new CohereError(`Cohere responded with ${res.status}`, res.status);
  return await res.json();
}
function thinksByDefault(model) {
  return /^command-a-(plus|reasoning)/.test(model);
}
async function cohereChat(fetchImpl, apiKey, options) {
  const raw = await post(fetchImpl, apiKey, "/chat", {
    model: options.model,
    messages: options.messages,
    ...options.documents?.length ? { documents: options.documents } : {},
    ...options.json ? { response_format: { type: "json_object" } } : {},
    ...thinksByDefault(options.model) ? { thinking: { type: "disabled" } } : {},
    temperature: 0.3,
    max_tokens: options.maxTokens ?? 500
  });
  const text2 = (raw.message?.content ?? []).filter((c) => c.type === "text" && typeof c.text === "string").map((c) => c.text).join("");
  const citations = (raw.message?.citations ?? []).filter((c) => !c.type || c.type === "TEXT_CONTENT").map((c) => ({
    start: c.start,
    end: c.end,
    text: c.text,
    sources: [...new Set((c.sources ?? []).map((s) => s.id ?? s.document?.id).filter((id) => Boolean(id)))]
  }));
  return { text: text2, citations };
}
async function cohereRerank(fetchImpl, apiKey, options) {
  const raw = await post(fetchImpl, apiKey, "/rerank", {
    model: options.model,
    query: options.query,
    documents: options.documents,
    top_n: options.topN
  });
  return (raw.results ?? []).map((r) => ({ index: r.index, score: r.relevance_score }));
}

// server/handler.ts
var LIMITS = {
  messages: 12,
  messageChars: 1e3,
  documents: 40,
  titleChars: 120,
  snippetChars: 600,
  queryChars: 300,
  rerankDocuments: 100,
  items: 12,
  itemChars: 120,
  requestsPerMinute: 20
};
var HELPER_PROMPT = `You are the helper inside FoodLoop, a community food-rescue app in Halifax, Nova Scotia.
Donors post surplus food; recipients reserve and collect it; partner food banks, fridges and shelters take donations.
Answer in two to four short sentences, in plain friendly language.
Use the provided documents for any fact about listings, places, times or amounts, and don't invent listings.
For food safety, follow standard guidance: chilled food at 4 \xB0C or colder, frozen at -18 \xB0C or colder, and no more than 2 hours in the 4\u201360 \xB0C danger zone. When unsure, say to leave it out.
If a question isn't about food, food rescue or using FoodLoop, say briefly that you can only help with FoodLoop.`;
var RECIPE_PROMPT = `You suggest simple recipes for a community kitchen using rescued food.
Reply with JSON only, shaped as {"recipes":[{"title":string,"uses":string[],"steps":string[],"minutes":number}]}.
Give exactly 3 recipes. Each uses the main ingredient, has 3 to 5 short steps, and only assumes common pantry staples beyond the listed items.`;
var BadRequest = class extends Error {
};
var isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function text(value, field, max) {
  if (typeof value !== "string" || !value.trim()) throw new BadRequest(`${field} must be a non-empty string.`);
  if (value.length > max) throw new BadRequest(`${field} must be ${max} characters or fewer.`);
  return value.trim();
}
function list(value, field, max) {
  if (!Array.isArray(value) || value.length === 0) throw new BadRequest(`${field} must be a non-empty list.`);
  if (value.length > max) throw new BadRequest(`${field} can have at most ${max} entries.`);
  return value;
}
function parseChat(body) {
  if (!isRecord(body)) throw new BadRequest("Body must be a JSON object.");
  const messages = list(body.messages, "messages", LIMITS.messages).map((m, i) => {
    if (!isRecord(m) || m.role !== "user" && m.role !== "assistant") throw new BadRequest(`messages[${i}].role must be user or assistant.`);
    return { role: m.role, content: text(m.content, `messages[${i}].content`, LIMITS.messageChars) };
  });
  if (messages[messages.length - 1].role !== "user") throw new BadRequest("The last message must be from the user.");
  if (body.documents !== void 0 && !Array.isArray(body.documents)) throw new BadRequest("documents must be a list.");
  const rawDocuments = body.documents ?? [];
  if (rawDocuments.length > LIMITS.documents) throw new BadRequest(`documents can have at most ${LIMITS.documents} entries.`);
  const documents = rawDocuments.map((d, i) => {
    if (!isRecord(d) || !isRecord(d.data)) throw new BadRequest(`documents[${i}] must have an id and data.`);
    return {
      id: text(d.id, `documents[${i}].id`, 80),
      data: { title: text(d.data.title, `documents[${i}].title`, LIMITS.titleChars), snippet: text(d.data.snippet, `documents[${i}].snippet`, LIMITS.snippetChars) }
    };
  });
  return { messages, documents };
}
function parseRerank(body) {
  if (!isRecord(body)) throw new BadRequest("Body must be a JSON object.");
  const query = text(body.query, "query", LIMITS.queryChars);
  const documents = list(body.documents, "documents", LIMITS.rerankDocuments).map((d, i) => text(d, `documents[${i}]`, LIMITS.snippetChars));
  const topN = typeof body.topN === "number" && Number.isInteger(body.topN) && body.topN > 0 ? Math.min(body.topN, documents.length) : documents.length;
  return { query, documents, topN };
}
function parseRecipes(body) {
  if (!isRecord(body)) throw new BadRequest("Body must be a JSON object.");
  const main = text(body.main, "main", LIMITS.itemChars);
  const others = (Array.isArray(body.others) ? body.others : []).slice(0, LIMITS.items).map((o, i) => text(o, `others[${i}]`, LIMITS.itemChars));
  return { main, others };
}
function readRecipes(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.recipes)) return [];
  return parsed.recipes.filter(isRecord).map((r) => ({
    title: typeof r.title === "string" ? r.title.slice(0, 80) : "",
    uses: Array.isArray(r.uses) ? r.uses.filter((u) => typeof u === "string").slice(0, 8) : [],
    steps: Array.isArray(r.steps) ? r.steps.filter((s) => typeof s === "string").slice(0, 6) : [],
    minutes: typeof r.minutes === "number" && r.minutes > 0 && r.minutes < 600 ? Math.round(r.minutes) : 0
  })).filter((r) => r.title && r.steps.length > 0).slice(0, 3);
}
function createRateLimiter(perMinute, now = Date.now) {
  const windows = /* @__PURE__ */ new Map();
  return (client) => {
    const t = now();
    const w = windows.get(client);
    if (!w || t - w.start >= 6e4) {
      windows.set(client, { start: t, count: 1 });
      if (windows.size > 5e3) windows.clear();
      return true;
    }
    w.count += 1;
    return w.count <= perMinute;
  };
}
function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = (env.ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin"
  };
}
function json(body, status, extra) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra }
  });
}
var defaultLimiter = createRateLimiter(LIMITS.requestsPerMinute);
async function handle(request, env, options = {}) {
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
  let body;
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
        documents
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
        { role: "user", content: prompt }
      ],
      json: true,
      maxTokens: 900
    });
    const recipes = readRecipes(raw);
    if (recipes.length === 0) return json({ error: "The model didn't return usable recipes. Try again." }, 502, cors);
    return json({ recipes }, 200, cors);
  } catch (err) {
    if (err instanceof BadRequest) return json({ error: err.message }, 400, cors);
    const status = err instanceof CohereError && err.status === 429 ? 429 : 502;
    if (status === 429) return json({ error: "The AI service is busy. Try again shortly." }, 429, cors);
    const reason = err instanceof CohereError ? `Cohere ${err.status}` : "Cohere unreachable";
    console.error(`FoodLoop AI proxy: ${route} failed (${reason})`);
    return json({ error: `The AI service couldn't answer right now (${reason}).` }, 502, cors);
  }
}

// server/worker.ts
var worker_default = {
  fetch(request, env) {
    return handle(request, env);
  }
};
export {
  worker_default as default
};
