import { assessSafety, minutesAboveLimit, shelfLifePercent } from "./safety";
import type { SensorReading } from "./types";

const now = new Date("2026-06-01T12:00:00Z");
const iso = (offsetMinutes: number) => new Date(now.getTime() + offsetMinutes * 60_000).toISOString();
const reading = (offsetMinutes: number, temperatureC: number): SensorReading => ({
  id: `r${offsetMinutes}`,
  temperatureC,
  humidity: 60,
  recordedAt: iso(offsetMinutes),
});

const base = {
  category: "produce" as const,
  storage: "room" as const,
  createdAt: iso(-24 * 60),
  bestBefore: iso(3 * 24 * 60),
  readings: [] as SensorReading[],
};

describe("shelfLifePercent", () => {
  it("measures the share of time left before best-before", () => {
    expect(shelfLifePercent({ createdAt: iso(-60), bestBefore: iso(60) }, now)).toBe(50);
  });
  it("clamps to 0 once expired and to 100 before posting", () => {
    expect(shelfLifePercent({ createdAt: iso(-120), bestBefore: iso(-60) }, now)).toBe(0);
    expect(shelfLifePercent({ createdAt: iso(60), bestBefore: iso(120) }, now)).toBe(100);
  });
});

describe("minutesAboveLimit", () => {
  it("counts warm intervals and runs the last one up to now", () => {
    const readings = [reading(-90, 3), reading(-60, 7), reading(-30, 3), reading(-10, 6)];
    expect(minutesAboveLimit(readings, 4, now)).toBe(30 + 10);
  });
  it("is order independent", () => {
    const readings = [reading(-10, 6), reading(-60, 7), reading(-30, 3)];
    expect(minutesAboveLimit(readings, 4, now)).toBe(40);
  });
});

describe("assessSafety", () => {
  it("rates shelf-stable produce in date as good", () => {
    const result = assessSafety(base, now);
    expect(result.level).toBe("good");
    expect(result.checks.map((c) => c.id)).toEqual(["date-ok"]);
  });

  it("flags food past best-before as unsafe", () => {
    expect(assessSafety({ ...base, bestBefore: iso(-1) }, now).level).toBe("unsafe");
  });

  it("asks for care when best-before is close", () => {
    expect(assessSafety({ ...base, bestBefore: iso(120) }, now).checks[0].id).toBe("use-soon");
  });

  it("warns when perishable food is left at room temperature", () => {
    const result = assessSafety({ ...base, category: "dairy" }, now);
    expect(result.level).toBe("caution");
    expect(result.checks.some((c) => c.id === "keep-cold")).toBe(true);
  });

  it("asks for a reading when refrigerated food has none", () => {
    const result = assessSafety({ ...base, storage: "fridge" }, now);
    expect(result.checks.some((c) => c.id === "no-reading")).toBe(true);
  });

  it("accepts a fresh cold fridge reading", () => {
    const result = assessSafety({ ...base, storage: "fridge", readings: [reading(-5, 3.2)] }, now);
    expect(result.level).toBe("good");
  });

  it("cautions on a single warm reading", () => {
    const result = assessSafety({ ...base, storage: "fridge", readings: [reading(-5, 6)] }, now);
    expect(result.level).toBe("caution");
    expect(result.checks.some((c) => c.id === "too-warm")).toBe(true);
  });

  it("marks food unsafe after more than two hours above 4 °C", () => {
    const readings = [reading(-180, 8), reading(-90, 9), reading(-10, 8)];
    const result = assessSafety({ ...base, storage: "fridge", readings }, now);
    expect(result.level).toBe("unsafe");
    expect(result.checks.some((c) => c.id === "danger-zone")).toBe(true);
  });

  it("notes when the latest reading is stale", () => {
    const result = assessSafety({ ...base, storage: "fridge", readings: [reading(-120, 2)] }, now);
    expect(result.checks.some((c) => c.id === "stale-reading")).toBe(true);
  });

  it("uses the -18 °C target for frozen food", () => {
    const result = assessSafety({ ...base, storage: "freezer", readings: [reading(-5, -10)] }, now);
    expect(result.checks.some((c) => c.id === "too-warm")).toBe(true);
  });
});
