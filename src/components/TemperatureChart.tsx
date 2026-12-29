import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FRIDGE_MAX_C } from "@/domain/safety";
import type { SensorReading } from "@/domain/types";
import { useReducedMotion } from "@/lib/useReducedMotion";

const hour = new Intl.DateTimeFormat("en-CA", { hour: "numeric" });

export default function TemperatureChart({ readings }: { readings: SensorReading[] }) {
  const reduceMotion = useReducedMotion();
  const data = readings.map((r) => ({ t: new Date(r.recordedAt).getTime(), temp: r.temperatureC }));
  return (
    <div className="h-48 w-full" role="img" aria-label={`Temperature over the last ${readings.length} readings`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2d9c64" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#2d9c64" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.1} />
          <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} tickFormatter={(t) => hour.format(t)} tick={{ fontSize: 11 }} stroke="currentColor" strokeOpacity={0.4} />
          <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} stroke="currentColor" strokeOpacity={0.4} unit="°" />
          <Tooltip labelFormatter={(t) => new Date(Number(t)).toLocaleString("en-CA")} formatter={(v) => [`${v} °C`, "Temperature"]} />
          <ReferenceLine y={FRIDGE_MAX_C} stroke="#dc2626" strokeDasharray="4 4" label={{ value: "4 °C", fontSize: 11, fill: "#dc2626", position: "insideTopRight" }} />
          <Area isAnimationActive={!reduceMotion} type="monotone" dataKey="temp" stroke="#1f7d50" strokeWidth={2} fill="url(#tempFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
