import type { Listing, NewListing, Organization, SensorReading } from "@/domain/types";
import { buildSeed } from "./seed";

export interface FoodLoopData {
  version: 1;
  listings: Listing[];
  organizations: Organization[];
}

export interface Repository {
  load(): FoodLoopData;
  save(data: FoodLoopData): void;
  reset(): FoodLoopData;
}

export const STORAGE_KEY = "foodloop:v1";

/**
 * Keeps everything in the browser's localStorage so the app runs with no
 * server, account or API key. Swapping this for an HTTP-backed repository
 * would not change the rest of the app.
 */
export function createLocalRepository(storage: Storage = window.localStorage, now: () => Date = () => new Date()): Repository {
  const fresh = (): FoodLoopData => ({ version: 1, ...buildSeed(now()) });

  return {
    load() {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as FoodLoopData;
          if (parsed?.version === 1 && Array.isArray(parsed.listings) && Array.isArray(parsed.organizations)) {
            return parsed;
          }
        } catch {
          // Corrupt data falls through to a fresh seed.
        }
      }
      const data = fresh();
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
      return data;
    },
    save(data) {
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
    },
    reset() {
      const data = fresh();
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
      return data;
    },
  };
}

export function newId(prefix: string): string {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
  return `${prefix}-${random}`;
}

export function createListing(input: NewListing, now: Date = new Date()): Listing {
  return { ...input, id: newId("listing"), status: "available", readings: [], createdAt: now.toISOString() };
}

export function addReading(listing: Listing, temperatureC: number, humidity: number, now: Date = new Date()): Listing {
  if (!Number.isFinite(temperatureC) || temperatureC < -40 || temperatureC > 60) {
    throw new RangeError("Temperature must be between -40 and 60 °C.");
  }
  if (!Number.isFinite(humidity) || humidity < 0 || humidity > 100) {
    throw new RangeError("Humidity must be between 0 and 100%.");
  }
  const reading: SensorReading = { id: newId("reading"), temperatureC, humidity, recordedAt: now.toISOString() };
  return { ...listing, readings: [...listing.readings, reading] };
}
