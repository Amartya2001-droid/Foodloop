import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { cancelReservation, markCollected, reserve, type ReservationInput } from "@/domain/lifecycle";
import type { Listing, NewListing, Organization } from "@/domain/types";
import { addReading, createListing, createLocalRepository, type FoodLoopData, type Repository } from "./repository";

interface StoreValue {
  listings: Listing[];
  organizations: Organization[];
  getListing(id: string): Listing | undefined;
  getOrganization(id: string): Organization | undefined;
  postListing(input: NewListing): Listing;
  reserveListing(id: string, input: ReservationInput): void;
  cancelReservation(id: string): void;
  markCollected(id: string): void;
  recordReading(id: string, temperatureC: number, humidity: number): void;
  resetDemo(): void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children, repository }: { children: ReactNode; repository?: Repository }) {
  const [repo] = useState(() => repository ?? createLocalRepository());
  const [data, setData] = useState<FoodLoopData>(() => repo.load());

  const commit = useCallback(
    (next: FoodLoopData) => {
      repo.save(next);
      setData(next);
    },
    [repo],
  );

  const updateListing = useCallback(
    (id: string, change: (l: Listing) => Listing) => {
      const current = data.listings.find((l) => l.id === id);
      if (!current) throw new Error("That listing no longer exists.");
      const updated = change(current);
      commit({ ...data, listings: data.listings.map((l) => (l.id === id ? updated : l)) });
    },
    [commit, data],
  );

  const value = useMemo<StoreValue>(
    () => ({
      listings: data.listings,
      organizations: data.organizations,
      getListing: (id) => data.listings.find((l) => l.id === id),
      getOrganization: (id) => data.organizations.find((o) => o.id === id),
      postListing(input) {
        const listing = createListing(input);
        commit({ ...data, listings: [listing, ...data.listings] });
        return listing;
      },
      reserveListing: (id, input) => updateListing(id, (l) => reserve(l, input)),
      cancelReservation: (id) => updateListing(id, cancelReservation),
      markCollected: (id) => updateListing(id, (l) => markCollected(l)),
      recordReading: (id, t, h) => updateListing(id, (l) => addReading(l, t, h)),
      resetDemo: () => setData(repo.reset()),
    }),
    [commit, data, repo, updateListing],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside <StoreProvider>.");
  return value;
}
