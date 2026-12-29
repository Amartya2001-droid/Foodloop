import { buildSeed } from "@/data/seed";
import { effectiveStatus } from "@/domain/lifecycle";
import { keywordRank, smartSearch, tokens } from "./smartSearch";

const now = new Date("2026-06-01T12:00:00Z");
const available = buildSeed(now).listings.filter((l) => effectiveStatus(l, now) === "available");

describe("keyword fallback", () => {
  it("drops filler words", () => {
    expect(tokens("I need some vegan food for 10!")).toEqual(["vegan", "food", "10"]);
  });

  it("ranks listings by how many request words they match", () => {
    const ranked = keywordRank("halal vegan dinner", available, now);
    expect(ranked[0].listing.id).toBe("seed-curry");
    expect(ranked[0].score).toBeCloseTo(2 / 3);
  });

  it("matches the start of longer words", () => {
    expect(keywordRank("sourd", available, now)[0].listing.id).toBe("seed-sourdough");
  });
});

describe("smartSearch", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses Cohere Rerank when AI is on", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ results: [{ index: 2, score: 0.91 }, { index: 0, score: 0.02 }] }))));
    const result = await smartSearch("something cold to drink", available, true, now);
    expect(result.engine).toBe("cohere");
    expect(result.matches).toEqual([{ listing: available[2], score: 0.91 }]);
  });

  it("falls back to keywords when AI is off or fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 502 })));
    expect((await smartSearch("yogurt", available, true, now)).engine).toBe("keywords");
    expect((await smartSearch("yogurt", available, false, now)).matches[0].listing.id).toBe("seed-yogurt");
  });
});
