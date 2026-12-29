import { addReading, createListing, createLocalRepository, STORAGE_KEY } from "./repository";

const now = new Date("2026-06-01T12:00:00Z");

describe("local repository", () => {
  it("seeds demo data on first load and persists it", () => {
    const repo = createLocalRepository(localStorage, () => now);
    const data = repo.load();
    expect(data.listings.length).toBeGreaterThan(0);
    expect(data.organizations.length).toBeGreaterThan(0);
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it("round-trips saved changes", () => {
    const repo = createLocalRepository(localStorage, () => now);
    const data = repo.load();
    repo.save({ ...data, listings: data.listings.slice(0, 1) });
    expect(createLocalRepository(localStorage, () => now).load().listings).toHaveLength(1);
  });

  it("recovers from corrupt storage", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    expect(createLocalRepository(localStorage, () => now).load().listings.length).toBeGreaterThan(0);
  });

  it("reset restores the seed", () => {
    const repo = createLocalRepository(localStorage, () => now);
    repo.save({ ...repo.load(), listings: [] });
    expect(repo.reset().listings.length).toBeGreaterThan(0);
  });
});

describe("listing helpers", () => {
  const input = {
    title: "Soup",
    description: "",
    category: "prepared" as const,
    quantity: "4 L",
    weightKg: 4,
    dietaryTags: [],
    storage: "fridge" as const,
    donorName: "Cafe",
    address: "Halifax",
    lat: 44.6,
    lng: -63.6,
    pickupStart: now.toISOString(),
    pickupEnd: now.toISOString(),
    bestBefore: now.toISOString(),
  };

  it("creates an available listing with an id", () => {
    const l = createListing(input, now);
    expect(l.id).toMatch(/^listing-/);
    expect(l.status).toBe("available");
    expect(l.createdAt).toBe(now.toISOString());
  });

  it("appends validated readings", () => {
    const l = addReading(createListing(input, now), 3.5, 60, now);
    expect(l.readings).toHaveLength(1);
    expect(() => addReading(l, 99, 50)).toThrow(RangeError);
    expect(() => addReading(l, 3, 120)).toThrow(RangeError);
  });
});
