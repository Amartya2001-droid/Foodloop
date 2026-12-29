import type { FoodCategory, Listing, SensorReading, StorageType } from "./types";

export type SafetyLevel = "good" | "caution" | "unsafe";

export interface SafetyCheck {
  id: string;
  level: SafetyLevel;
  message: string;
}

export interface SafetyAssessment {
  level: SafetyLevel;
  /** Share of the shelf life left between posting and best-before, 0–100. */
  shelfLifePercent: number;
  checks: SafetyCheck[];
}

/** Health Canada recommends keeping a fridge at 4 °C or colder. */
export const FRIDGE_MAX_C = 4;
/** Freezers should hold -18 °C or colder. */
export const FREEZER_MAX_C = -18;
/** Perishable food should not sit in the 4–60 °C danger zone for over 2 hours. */
export const DANGER_ZONE_LIMIT_MINUTES = 120;
/** A sensor reading older than this no longer says much about the food now. */
export const STALE_READING_MINUTES = 30;

const PERISHABLE: ReadonlySet<FoodCategory> = new Set(["dairy", "prepared", "protein"]);

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

function limitFor(storage: StorageType): number | undefined {
  if (storage === "fridge") return FRIDGE_MAX_C;
  if (storage === "freezer") return FREEZER_MAX_C;
  return undefined;
}

/**
 * Minutes spent above `limit`, counting each interval between two readings
 * as warm when the earlier reading was warm. The latest reading counts up to `now`.
 */
export function minutesAboveLimit(readings: SensorReading[], limit: number, now: Date): number {
  const sorted = [...readings].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
  let total = 0;
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (current.temperatureC <= limit) continue;
    const start = new Date(current.recordedAt).getTime();
    const end = i + 1 < sorted.length ? new Date(sorted[i + 1].recordedAt).getTime() : now.getTime();
    total += Math.max(0, end - start);
  }
  return Math.round(total / MINUTE);
}

export function shelfLifePercent(listing: Pick<Listing, "createdAt" | "bestBefore">, now: Date): number {
  const start = new Date(listing.createdAt).getTime();
  const end = new Date(listing.bestBefore).getTime();
  if (end <= start) return 0;
  const left = (end - now.getTime()) / (end - start);
  return Math.round(Math.min(1, Math.max(0, left)) * 100);
}

const RANK: Record<SafetyLevel, number> = { good: 0, caution: 1, unsafe: 2 };

/** Transparent, rule-based food safety check. Every result says why. */
export function assessSafety(
  listing: Pick<Listing, "category" | "storage" | "bestBefore" | "createdAt" | "readings">,
  now: Date = new Date(),
): SafetyAssessment {
  const checks: SafetyCheck[] = [];
  const bestBefore = new Date(listing.bestBefore).getTime();
  const hoursLeft = (bestBefore - now.getTime()) / HOUR;

  if (hoursLeft <= 0) {
    checks.push({ id: "expired", level: "unsafe", message: "Past its best-before time." });
  } else if (hoursLeft <= 24) {
    checks.push({ id: "use-soon", level: "caution", message: "Best before is within 24 hours. Use it soon." });
  } else {
    checks.push({ id: "date-ok", level: "good", message: "Within its best-before date." });
  }

  if (listing.storage === "room" && PERISHABLE.has(listing.category)) {
    checks.push({
      id: "keep-cold",
      level: "caution",
      message: "This kind of food should be kept cold. Ask how long it has been out.",
    });
  }

  const limit = limitFor(listing.storage);
  if (limit !== undefined) {
    const latest = [...listing.readings].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
    if (!latest) {
      checks.push({ id: "no-reading", level: "caution", message: "No temperature reading recorded yet." });
    } else {
      const ageMinutes = (now.getTime() - new Date(latest.recordedAt).getTime()) / MINUTE;
      const warmMinutes = minutesAboveLimit(listing.readings, limit, now);
      if (listing.storage === "fridge" && warmMinutes > DANGER_ZONE_LIMIT_MINUTES) {
        checks.push({
          id: "danger-zone",
          level: "unsafe",
          message: `Above ${FRIDGE_MAX_C} °C for about ${Math.round(warmMinutes / 60)} h, past the 2-hour limit.`,
        });
      } else if (latest.temperatureC > limit) {
        checks.push({
          id: "too-warm",
          level: "caution",
          message: `Last reading ${latest.temperatureC.toFixed(1)} °C is above the ${limit} °C target.`,
        });
      } else {
        checks.push({
          id: "temp-ok",
          level: "good",
          message: `Last reading ${latest.temperatureC.toFixed(1)} °C is within the ${limit} °C target.`,
        });
      }
      if (ageMinutes > STALE_READING_MINUTES) {
        checks.push({
          id: "stale-reading",
          level: "caution",
          message: `Last reading is ${Math.round(ageMinutes / 60) || 1} h old.`,
        });
      }
    }
  }

  const level = checks.reduce<SafetyLevel>((worst, c) => (RANK[c.level] > RANK[worst] ? c.level : worst), "good");
  return { level, shelfLifePercent: shelfLifePercent(listing, now), checks };
}
