import { CATEGORY_LABELS, type DietaryTag, type FoodCategory, type Listing } from "./types";
import { assessSafety } from "./safety";

export interface ListingFilters {
  query: string;
  category: FoodCategory | "all";
  dietary: DietaryTag[];
  sort: "soonest" | "newest" | "freshest";
}

export const DEFAULT_FILTERS: ListingFilters = { query: "", category: "all", dietary: [], sort: "soonest" };

export function filterListings(listings: Listing[], f: ListingFilters, now: Date = new Date()): Listing[] {
  const q = f.query.trim().toLowerCase();
  const matches = listings.filter((l) => {
    if (f.category !== "all" && l.category !== f.category) return false;
    if (!f.dietary.every((tag) => l.dietaryTags.includes(tag))) return false;
    if (!q) return true;
    return [l.title, l.description, l.donorName, l.address, CATEGORY_LABELS[l.category]].some((s) => s.toLowerCase().includes(q));
  });

  const by = {
    soonest: (a: Listing, b: Listing) => a.pickupEnd.localeCompare(b.pickupEnd),
    newest: (a: Listing, b: Listing) => b.createdAt.localeCompare(a.createdAt),
    freshest: (a: Listing, b: Listing) => assessSafety(b, now).shelfLifePercent - assessSafety(a, now).shelfLifePercent,
  }[f.sort];
  return [...matches].sort(by);
}
