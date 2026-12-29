import { summarizeFridge } from "./fridge";

const now = new Date("2026-06-01T12:00:00Z");
const r = (hoursAgo: number, temperatureC: number) => ({
  id: String(hoursAgo),
  temperatureC,
  humidity: 60,
  recordedAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
});

describe("summarizeFridge", () => {
  it("reports no data without readings", () => {
    expect(summarizeFridge([], now).status).toBe("no-data");
  });
  it("is ok when the latest reading is cold", () => {
    const s = summarizeFridge([r(3, 7), r(2, 3), r(0.1, 3.5)], now);
    expect(s).toMatchObject({ status: "ok", minC: 3, maxC: 7, warmMinutes24h: 60 });
  });
  it("is warm when the latest reading is above 4 °C", () => {
    expect(summarizeFridge([r(0.1, 5.2)], now).status).toBe("warm");
  });
  it("is offline when the sensor has been quiet for hours", () => {
    expect(summarizeFridge([r(5, 3)], now).status).toBe("offline");
  });
  it("ignores readings older than a day for the range", () => {
    expect(summarizeFridge([r(30, -5), r(0.2, 3)], now).minC).toBe(3);
  });
});
