import { buildSeed } from "@/data/seed";
import { aiChat, AiUnavailable, isAiEnabled, resetAiStatus } from "./client";
import { buildDocuments, describeListing } from "./documents";

const now = new Date("2026-06-01T12:00:00Z");

describe("AI client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetAiStatus();
  });

  it("is enabled only when the proxy says so (dev mounts it at /api/ai)", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ enabled: true })));
    vi.stubGlobal("fetch", fetchMock);
    expect(await isAiEnabled()).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith("/api/ai/status", expect.anything());
  });

  it("treats a missing or broken proxy as disabled", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    expect(await isAiEnabled()).toBe(false);
    resetAiStatus();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 404 })));
    expect(await isAiEnabled()).toBe(false);
  });

  it("surfaces the proxy's error message", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "Too many requests." }), { status: 429 })));
    await expect(aiChat([{ role: "user", content: "hi" }], [])).rejects.toThrow(AiUnavailable);
  });

  it("sends at most the last 8 messages", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ text: "ok", citations: [] })));
    vi.stubGlobal("fetch", fetchMock);
    const many = Array.from({ length: 11 }, (_, i) => ({ role: i % 2 ? ("assistant" as const) : ("user" as const), content: `m${i}` }));
    await aiChat(many, []);
    const sent = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(sent.messages).toHaveLength(8);
    expect(sent.messages.at(-1).content).toBe("m10");
  });
});

describe("grounding documents", () => {
  const { listings, organizations } = buildSeed(now);

  it("includes only food that can still be picked up, plus partners", () => {
    const docs = buildDocuments(listings, organizations, now);
    const ids = docs.map((d) => d.id);
    expect(ids).toContain("seed-curry");
    expect(ids).not.toContain("seed-pantry");
    expect(ids).not.toContain("seed-muffins");
    expect(ids).toContain("org-harbourview-fridge");
    expect(docs.every((d) => d.data.snippet.length <= 600 && d.data.title.length <= 120)).toBe(true);
  });

  it("describes a listing with the facts people ask about", () => {
    const curry = listings.find((l) => l.id === "seed-curry")!;
    const text = describeListing(curry, now);
    expect(text).toMatch(/Vegetable curry trays/);
    expect(text).toMatch(/vegan, gluten-free, halal/);
    expect(text).toMatch(/safety: caution/);
  });
});
