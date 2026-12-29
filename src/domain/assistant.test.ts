import { buildSeed } from "@/data/seed";
import { answer, FALLBACK } from "./assistant";

const now = new Date("2026-06-01T12:00:00Z");
const ctx = { ...buildSeed(now), now };

describe("assistant", () => {
  it("explains how to post food", () => {
    const r = answer("How do I donate leftovers?", ctx);
    expect(r.text).toMatch(/Post food/);
    expect(r.link?.to).toBe("/post");
  });

  it("gives fridge temperature guidance", () => {
    expect(answer("How cold should the fridge be?", ctx).text).toMatch(/4 °C/);
  });

  it("answers from live data", () => {
    expect(answer("What's available?", ctx).text).toMatch(/4 listings are ready now/);
    expect(answer("any bakery available?", ctx).text).toMatch(/sourdough/i);
    expect(answer("how much food has been saved", ctx).text).toMatch(/59 kg/);
  });

  it("lists partner places", () => {
    expect(answer("Where is a food bank?", ctx).text).toMatch(/South End Neighbourhood Pantry/);
  });

  it("falls back politely", () => {
    expect(answer("what's the weather", ctx).text).toBe(FALLBACK);
    expect(answer("   ", ctx).text).toBe(FALLBACK);
  });
});
