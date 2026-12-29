/**
 * Thin client for the two Cohere v2 endpoints FoodLoop uses. Runs only on
 * the server side (Vite dev middleware or a Cloudflare Worker), so the API
 * key never reaches the browser.
 */

export const COHERE_API = "https://api.cohere.com/v2";
export const DEFAULT_CHAT_MODEL = "command-a-plus-05-2026";
export const DEFAULT_RERANK_MODEL = "rerank-v5.0-fast";

export type Fetch = typeof fetch;

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatDocument {
  id: string;
  data: { title: string; snippet: string };
}

export interface Citation {
  start: number;
  end: number;
  text: string;
  sources: string[];
}

export class CohereError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function post<T>(fetchImpl: Fetch, apiKey: string, path: string, body: unknown): Promise<T> {
  const res = await fetchImpl(`${COHERE_API}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Client-Name": "foodloop",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new CohereError(`Cohere responded with ${res.status}`, res.status);
  return (await res.json()) as T;
}

interface RawChatResponse {
  message?: {
    content?: { type: string; text?: string }[];
    citations?: { start: number; end: number; text: string; sources?: { id?: string; document?: { id?: string } }[] }[];
  };
}

export async function cohereChat(
  fetchImpl: Fetch,
  apiKey: string,
  options: { model: string; messages: ChatMessage[]; documents?: ChatDocument[]; json?: boolean; maxTokens?: number },
): Promise<{ text: string; citations: Citation[] }> {
  const raw = await post<RawChatResponse>(fetchImpl, apiKey, "/chat", {
    model: options.model,
    messages: options.messages,
    ...(options.documents?.length ? { documents: options.documents } : {}),
    ...(options.json ? { response_format: { type: "json_object" } } : {}),
    temperature: 0.3,
    max_tokens: options.maxTokens ?? 500,
  });
  const text = (raw.message?.content ?? [])
    .filter((c) => c.type === "text" && typeof c.text === "string")
    .map((c) => c.text)
    .join("");
  const citations = (raw.message?.citations ?? []).map((c) => ({
    start: c.start,
    end: c.end,
    text: c.text,
    sources: [...new Set((c.sources ?? []).map((s) => s.id ?? s.document?.id).filter((id): id is string => Boolean(id)))],
  }));
  return { text, citations };
}

interface RawRerankResponse {
  results?: { index: number; relevance_score: number }[];
}

export async function cohereRerank(
  fetchImpl: Fetch,
  apiKey: string,
  options: { model: string; query: string; documents: string[]; topN: number },
): Promise<{ index: number; score: number }[]> {
  const raw = await post<RawRerankResponse>(fetchImpl, apiKey, "/rerank", {
    model: options.model,
    query: options.query,
    documents: options.documents,
    top_n: options.topN,
  });
  return (raw.results ?? []).map((r) => ({ index: r.index, score: r.relevance_score }));
}
