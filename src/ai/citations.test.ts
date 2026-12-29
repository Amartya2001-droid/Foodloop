import { citedSources, splitCitations } from "./citations";

const text = "Try the curry or the sourdough today.";

describe("splitCitations", () => {
  it("marks cited spans and keeps the rest as plain text", () => {
    const segments = splitCitations(text, [
      { start: 8, end: 13, text: "curry", sources: ["seed-curry"] },
      { start: 21, end: 30, text: "sourdough", sources: ["seed-sourdough"] },
    ]);
    expect(segments.map((s) => s.text).join("")).toBe(text);
    expect(segments.filter((s) => s.sources).map((s) => s.text)).toEqual(["curry", "sourdough"]);
  });

  it("drops overlapping, sourceless and out-of-range spans", () => {
    const segments = splitCitations(text, [
      { start: 8, end: 13, text: "curry", sources: ["a"] },
      { start: 10, end: 20, text: "rry or the", sources: ["b"] },
      { start: 0, end: 3, text: "Try", sources: [] },
      { start: 30, end: 99, text: "", sources: ["c"] },
    ]);
    expect(segments.filter((s) => s.sources)).toEqual([{ text: "curry", sources: ["a"] }]);
    expect(segments.map((s) => s.text).join("")).toBe(text);
  });

  it("lists unique sources in citation order", () => {
    expect(citedSources([{ start: 0, end: 1, text: "", sources: ["b", "a"] }, { start: 2, end: 3, text: "", sources: ["a", "c"] }])).toEqual(["b", "a", "c"]);
  });
});
