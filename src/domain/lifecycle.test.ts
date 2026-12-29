import { cancelReservation, effectiveStatus, LifecycleError, markCollected, reserve } from "./lifecycle";
import type { Listing } from "./types";

const now = new Date("2026-06-01T12:00:00Z");
const at = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();

const listing: Listing = {
  id: "l1",
  title: "Sourdough",
  description: "",
  category: "bakery",
  quantity: "6 loaves",
  weightKg: 3,
  dietaryTags: ["vegan"],
  storage: "room",
  donorName: "North End Bakery",
  address: "Halifax",
  lat: 44.66,
  lng: -63.59,
  pickupStart: at(-1),
  pickupEnd: at(6),
  bestBefore: at(24),
  status: "available",
  readings: [],
  createdAt: at(-2),
};

const input = { name: "Sam", contact: "sam@example.com", pickupAt: at(2) };

describe("effectiveStatus", () => {
  it("keeps available food available inside its window", () => {
    expect(effectiveStatus(listing, now)).toBe("available");
  });
  it("reads as expired after the pickup window", () => {
    expect(effectiveStatus(listing, new Date(at(7)))).toBe("expired");
  });
  it("reads as expired after best-before even if the window is open", () => {
    expect(effectiveStatus({ ...listing, bestBefore: at(-0.5) }, now)).toBe("expired");
  });
  it("never rewrites a reserved listing", () => {
    expect(effectiveStatus({ ...listing, status: "reserved" }, new Date(at(48)))).toBe("reserved");
  });
});

describe("reserve", () => {
  it("records the reservation", () => {
    const next = reserve(listing, { ...input, name: "  Sam ", note: " " }, now);
    expect(next.status).toBe("reserved");
    expect(next.reservation).toMatchObject({ name: "Sam", pickupAt: at(2), reservedAt: now.toISOString() });
    expect(next.reservation?.note).toBeUndefined();
    expect(listing.status).toBe("available");
  });

  it.each([
    [{ ...input, name: "" }, /name/],
    [{ ...input, contact: " " }, /phone number or email/],
    [{ ...input, pickupAt: "not a date" }, /Choose a pickup time/],
    [{ ...input, pickupAt: at(-0.5) }, /future/],
    [{ ...input, pickupAt: at(8) }, /pickup window/],
  ])("rejects invalid input %#", (bad, message) => {
    expect(() => reserve(listing, bad, now)).toThrow(message);
  });

  it("refuses food that is already reserved", () => {
    const taken = reserve(listing, input, now);
    expect(() => reserve(taken, input, now)).toThrow(LifecycleError);
  });
});

describe("cancel and collect", () => {
  it("returns cancelled food to available", () => {
    const back = cancelReservation(reserve(listing, input, now));
    expect(back.status).toBe("available");
    expect(back.reservation).toBeUndefined();
  });

  it("marks a reserved pickup collected with a timestamp", () => {
    const done = markCollected(reserve(listing, input, now), new Date(at(2)));
    expect(done.status).toBe("collected");
    expect(done.reservation?.collectedAt).toBe(at(2));
  });

  it("rejects transitions from the wrong state", () => {
    expect(() => cancelReservation(listing)).toThrow(LifecycleError);
    expect(() => markCollected(listing)).toThrow(LifecycleError);
  });
});
