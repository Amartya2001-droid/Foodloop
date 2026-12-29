/**
 * Browser side of the AI features. It only ever talks to FoodLoop's own
 * proxy (never to Cohere directly), so no key is needed or exposed here.
 * When no proxy is configured or it says AI is off, every feature falls
 * back to its built-in, offline behaviour.
 */

export interface AiCitation {
  start: number;
  end: number;
  text: string;
  sources: string[];
}

export interface AiChatReply {
  text: string;
  citations: AiCitation[];
}

export interface AiRecipe {
  title: string;
  uses: string[];
  steps: string[];
  minutes: number;
}

export interface AiDocument {
  id: string;
  data: { title: string; snippet: string };
}

export class AiUnavailable extends Error {}

/** In dev the Vite server mounts the proxy at /api/ai; static builds need VITE_AI_API_URL. */
export function aiBaseUrl(): string | undefined {
  const configured = import.meta.env.VITE_AI_API_URL as string | undefined;
  if (configured) return configured.replace(/\/+$/, "");
  return import.meta.env.DEV ? "/api/ai" : undefined;
}

let statusPromise: Promise<boolean> | undefined;

export function isAiEnabled(): Promise<boolean> {
  const base = aiBaseUrl();
  if (!base) return Promise.resolve(false);
  statusPromise ??= fetch(`${base}/status`, { headers: { Accept: "application/json" } })
    .then(async (res) => res.ok && ((await res.json()) as { enabled?: unknown }).enabled === true)
    .catch(() => false);
  return statusPromise;
}

/** For tests: forget the cached status check. */
export function resetAiStatus() {
  statusPromise = undefined;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const base = aiBaseUrl();
  if (!base) throw new AiUnavailable("AI is not configured.");
  const res = await fetch(`${base}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new AiUnavailable(data.error ?? `AI request failed (${res.status}).`);
  return data;
}

export function aiChat(messages: { role: "user" | "assistant"; content: string }[], documents: AiDocument[]): Promise<AiChatReply> {
  return post<AiChatReply>("chat", { messages: messages.slice(-8), documents });
}

export async function aiRerank(query: string, documents: string[], topN?: number): Promise<{ index: number; score: number }[]> {
  const { results } = await post<{ results: { index: number; score: number }[] }>("rerank", { query, documents, topN });
  return results;
}

export async function aiRecipes(main: string, others: string[]): Promise<AiRecipe[]> {
  const { recipes } = await post<{ recipes: AiRecipe[] }>("recipes", { main, others });
  return recipes;
}
