import type { AiCitation } from "./client";

export interface Segment {
  text: string;
  sources?: string[];
}

/** Split a reply into plain and cited segments, ignoring overlapping or out-of-range spans. */
export function splitCitations(text: string, citations: AiCitation[]): Segment[] {
  const spans = [...citations]
    .filter((c) => c.start >= 0 && c.end <= text.length && c.end > c.start && c.sources.length > 0)
    .sort((a, b) => a.start - b.start);
  const out: Segment[] = [];
  let at = 0;
  for (const c of spans) {
    if (c.start < at) continue;
    if (c.start > at) out.push({ text: text.slice(at, c.start) });
    out.push({ text: text.slice(c.start, c.end), sources: c.sources });
    at = c.end;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

/** Unique source ids in the order they're first cited. */
export function citedSources(citations: AiCitation[]): string[] {
  return [...new Set(citations.flatMap((c) => c.sources))];
}
