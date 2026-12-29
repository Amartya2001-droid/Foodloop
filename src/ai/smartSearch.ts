import type { Listing } from "@/domain/types";
import { aiRerank } from "./client";
import { describeListing } from "./documents";

export interface Match {
  listing: Listing;
  /** 0–1. Cohere's relevance score, or a keyword-overlap score offline. */
  score: number;
}

export interface SmartSearchResult {
  engine: "cohere" | "keywords";
  matches: Match[];
}

const STOP = new Set("a an and any are at for from i in is it me my need of on or some something the to want we with".split(" "));

export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

/** Offline fallback: share of query words found in each listing's description. */
export function keywordRank(query: string, listings: Listing[], now: Date = new Date()): Match[] {
  const words = [...new Set(tokens(query))];
  if (words.length === 0) return [];
  return listings
    .map((listing) => {
      const haystack = new Set(tokens(describeListing(listing, now)));
      const hits = words.filter((w) => haystack.has(w) || [...haystack].some((h) => h.startsWith(w) && w.length >= 4)).length;
      return { listing, score: hits / words.length };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score);
}

/** Rank listings for a plain-language request, with Cohere Rerank when available. */
export async function smartSearch(query: string, listings: Listing[], useAi: boolean, now: Date = new Date()): Promise<SmartSearchResult> {
  if (useAi && listings.length > 0) {
    try {
      const results = await aiRerank(query, listings.map((l) => describeListing(l, now)), Math.min(5, listings.length));
      const matches = results
        .filter((r) => r.index >= 0 && r.index < listings.length && r.score >= 0.05)
        .map((r) => ({ listing: listings[r.index], score: r.score }));
      return { engine: "cohere", matches };
    } catch {
      // Fall through to the offline ranking.
    }
  }
  return { engine: "keywords", matches: keywordRank(query, listings, now).slice(0, 5) };
}
