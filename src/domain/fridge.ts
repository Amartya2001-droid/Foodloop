import { FRIDGE_MAX_C, minutesAboveLimit, STALE_READING_MINUTES } from "./safety";
import type { SensorReading } from "./types";

export type FridgeStatus = "ok" | "warm" | "offline" | "no-data";

export interface FridgeSummary {
  status: FridgeStatus;
  latest?: SensorReading;
  minC?: number;
  maxC?: number;
  warmMinutes24h: number;
}

/** Summarize the last 24 hours of a community fridge's sensor. */
export function summarizeFridge(readings: SensorReading[] = [], now: Date = new Date()): FridgeSummary {
  const dayAgo = now.getTime() - 86_400_000;
  const recent = readings.filter((r) => new Date(r.recordedAt).getTime() >= dayAgo);
  const latest = [...readings].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
  if (!latest) return { status: "no-data", warmMinutes24h: 0 };

  const temps = recent.map((r) => r.temperatureC);
  const ageMinutes = (now.getTime() - new Date(latest.recordedAt).getTime()) / 60_000;
  const status: FridgeStatus = ageMinutes > STALE_READING_MINUTES * 4 ? "offline" : latest.temperatureC > FRIDGE_MAX_C ? "warm" : "ok";

  return {
    status,
    latest,
    minC: temps.length ? Math.min(...temps) : undefined,
    maxC: temps.length ? Math.max(...temps) : undefined,
    warmMinutes24h: minutesAboveLimit(recent, FRIDGE_MAX_C, now),
  };
}
