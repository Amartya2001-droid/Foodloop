import { formatKg, formatRelative } from "./format";

describe("format helpers", () => {
  const now = new Date("2026-06-01T12:00:00Z");
  it("formats relative times in minutes, hours and days", () => {
    expect(formatRelative("2026-06-01T12:30:00Z", now)).toBe("in 30 minutes");
    expect(formatRelative("2026-06-01T09:00:00Z", now)).toBe("3 hours ago");
    expect(formatRelative("2026-06-05T12:00:00Z", now)).toBe("in 4 days");
  });
  it("formats kilograms", () => {
    expect(formatKg(12.345)).toBe("12.3 kg");
  });
});
