import { FOOD_CATEGORIES, type FoodCategory, type Listing } from "./types";

/** Feeding America counts 1.2 lb (about 0.54 kg) of food as one meal. */
export const KG_PER_MEAL = 0.544;
/** Rough CO2-equivalent avoided per kg of food kept out of landfill. An estimate, not a measurement. */
export const CO2E_PER_KG = 2.5;

export interface ImpactSummary {
  collectedCount: number;
  activeReservations: number;
  availableCount: number;
  kgRescued: number;
  mealsEstimate: number;
  co2eKgEstimate: number;
  donorCount: number;
  byCategory: { category: FoodCategory; kg: number }[];
  /** Kilograms collected per day for the last `days` days, oldest first (UTC dates). */
  daily: { date: string; kg: number }[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function summarizeImpact(listings: Listing[], now: Date = new Date(), days = 7): ImpactSummary {
  const collected = listings.filter((l) => l.status === "collected");
  const kgRescued = collected.reduce((sum, l) => sum + l.weightKg, 0);

  const byCategory = FOOD_CATEGORIES.map((category) => ({
    category,
    kg: round1(collected.filter((l) => l.category === category).reduce((s, l) => s + l.weightKg, 0)),
  })).filter((c) => c.kg > 0);

  const daily: ImpactSummary["daily"] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(now.getTime() - i * 86_400_000).toISOString().slice(0, 10);
    const kg = collected
      .filter((l) => (l.reservation?.collectedAt ?? "").slice(0, 10) === day)
      .reduce((s, l) => s + l.weightKg, 0);
    daily.push({ date: day, kg: round1(kg) });
  }

  return {
    collectedCount: collected.length,
    activeReservations: listings.filter((l) => l.status === "reserved").length,
    availableCount: listings.filter((l) => l.status === "available").length,
    kgRescued: round1(kgRescued),
    mealsEstimate: Math.floor(kgRescued / KG_PER_MEAL),
    co2eKgEstimate: round1(kgRescued * CO2E_PER_KG),
    donorCount: new Set(collected.map((l) => l.donorName.trim().toLowerCase())).size,
    byCategory,
    daily,
  };
}
