import { buildSeed } from "@/data/seed";
import { DEFAULT_FILTERS, filterListings } from "./filters";

const now = new Date("2026-06-01T12:00:00Z");
const { listings } = buildSeed(now);

describe("filterListings", () => {
  it("returns everything with default filters, closing soonest first", () => {
    const result = filterListings(listings, DEFAULT_FILTERS, now);
    expect(result).toHaveLength(listings.length);
    for (let i = 1; i < result.length; i++) {
      expect(result[i - 1].pickupEnd <= result[i].pickupEnd).toBe(true);
    }
  });

  it("searches title, description, donor and category label", () => {
    const titles = (query: string) => filterListings(listings, { ...DEFAULT_FILTERS, query }, now).map((l) => l.title);
    expect(titles("sourdough")).toEqual(["Day-old sourdough loaves"]);
    expect(titles("NORTHWOOD")).toHaveLength(2);
    expect(titles("prepared meals")).toEqual(["Vegetable curry trays"]);
  });

  it("filters by category and requires every dietary tag", () => {
    const bakery = filterListings(listings, { ...DEFAULT_FILTERS, category: "bakery" }, now);
    expect(bakery.every((l) => l.category === "bakery")).toBe(true);
    const halalVegan = filterListings(listings, { ...DEFAULT_FILTERS, dietary: ["vegan", "halal"] }, now);
    expect(halalVegan.map((l) => l.title)).toEqual(["Vegetable curry trays"]);
  });

  it("sorts by shelf life left", () => {
    const result = filterListings(listings, { ...DEFAULT_FILTERS, sort: "freshest" }, now);
    expect(result[0].title).toBe("Canned beans and pasta");
  });
});
