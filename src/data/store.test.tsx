import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { StoreProvider, useStore } from "./store";

const wrapper = ({ children }: { children: ReactNode }) => <StoreProvider>{children}</StoreProvider>;

describe("useStore", () => {
  it("throws outside the provider", () => {
    expect(() => renderHook(() => useStore())).toThrow(/StoreProvider/);
  });

  it("posts, reserves and collects a listing, persisting each step", () => {
    const { result } = renderHook(() => useStore(), { wrapper });
    const start = new Date(Date.now() - 60_000).toISOString();
    const end = new Date(Date.now() + 6 * 3_600_000).toISOString();

    let id = "";
    act(() => {
      id = result.current.postListing({
        title: "Soup",
        description: "Lentil soup",
        category: "prepared",
        quantity: "4 L",
        weightKg: 4,
        dietaryTags: ["vegan"],
        storage: "fridge",
        donorName: "Cafe",
        address: "Halifax",
        lat: 44.6,
        lng: -63.6,
        pickupStart: start,
        pickupEnd: end,
        bestBefore: end,
      }).id;
    });
    expect(result.current.listings[0].id).toBe(id);

    act(() => result.current.recordReading(id, 3, 60));
    act(() =>
      result.current.reserveListing(id, {
        name: "Sam",
        contact: "sam@example.com",
        pickupAt: new Date(Date.now() + 3_600_000).toISOString(),
      }),
    );
    expect(result.current.getListing(id)?.status).toBe("reserved");

    act(() => result.current.markCollected(id));
    expect(result.current.getListing(id)?.status).toBe("collected");
    expect(result.current.getListing(id)?.readings).toHaveLength(1);
    expect(localStorage.getItem("foodloop:v1")).toContain('"collected"');
  });
});
