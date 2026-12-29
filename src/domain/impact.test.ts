import { summarizeImpact } from "./impact";
import type { Listing } from "./types";

const now = new Date("2026-06-07T18:00:00Z");

function listing(overrides: Partial<Listing>): Listing {
  return {
    id: Math.random().toString(36).slice(2),
    title: "Bread",
    description: "",
    category: "bakery",
    quantity: "1 bag",
    weightKg: 1,
    dietaryTags: [],
    storage: "room",
    donorName: "Baker",
    address: "Halifax",
    lat: 44.65,
    lng: -63.58,
    pickupStart: now.toISOString(),
    pickupEnd: now.toISOString(),
    bestBefore: now.toISOString(),
    status: "available",
    readings: [],
    createdAt: now.toISOString(),
    ...overrides,
  };
}

const collected = (kg: number, day: string, extra: Partial<Listing> = {}) =>
  listing({
    status: "collected",
    weightKg: kg,
    reservation: { name: "A", contact: "a", pickupAt: day, reservedAt: day, collectedAt: `${day}T15:00:00Z` },
    ...extra,
  });

describe("summarizeImpact", () => {
  it("returns zeros for an empty list", () => {
    const s = summarizeImpact([], now);
    expect(s.kgRescued).toBe(0);
    expect(s.mealsEstimate).toBe(0);
    expect(s.daily).toHaveLength(7);
    expect(s.byCategory).toEqual([]);
  });

  it("only counts collected food toward impact", () => {
    const s = summarizeImpact(
      [collected(5.44, "2026-06-07"), listing({ weightKg: 100 }), listing({ status: "reserved", weightKg: 50 })],
      now,
    );
    expect(s.kgRescued).toBe(5.4);
    expect(s.mealsEstimate).toBe(10);
    expect(s.co2eKgEstimate).toBe(13.6);
    expect(s.collectedCount).toBe(1);
    expect(s.activeReservations).toBe(1);
    expect(s.availableCount).toBe(1);
  });

  it("groups by category and counts distinct donors", () => {
    const s = summarizeImpact(
      [
        collected(2, "2026-06-06", { donorName: "Baker" }),
        collected(3, "2026-06-06", { donorName: " baker ", category: "produce" }),
        collected(1, "2026-06-05", { donorName: "Grocer", category: "produce" }),
      ],
      now,
    );
    expect(s.donorCount).toBe(2);
    expect(s.byCategory).toEqual([
      { category: "produce", kg: 4 },
      { category: "bakery", kg: 2 },
    ]);
  });

  it("buckets collections by day, oldest first", () => {
    const s = summarizeImpact([collected(2, "2026-06-07"), collected(1.5, "2026-06-01"), collected(9, "2026-05-01")], now);
    expect(s.daily[0]).toEqual({ date: "2026-06-01", kg: 1.5 });
    expect(s.daily[6]).toEqual({ date: "2026-06-07", kg: 2 });
    expect(s.daily.reduce((a, d) => a + d.kg, 0)).toBe(3.5);
  });
});
