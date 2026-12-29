import { Leaf, Scale, Truck, Users, Utensils } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import PageHeader from "@/components/PageHeader";
import { useStore } from "@/data/store";
import { CO2E_PER_KG, KG_PER_MEAL, summarizeImpact } from "@/domain/impact";
import { CATEGORY_LABELS } from "@/domain/types";
import { formatKg } from "@/lib/format";
import { useReducedMotion } from "@/lib/useReducedMotion";

const weekday = new Intl.DateTimeFormat("en-CA", { weekday: "short", timeZone: "UTC" });

export default function ImpactPage() {
  const { listings } = useStore();
  const reduceMotion = useReducedMotion();
  const s = summarizeImpact(listings);
  const maxCategory = Math.max(1, ...s.byCategory.map((c) => c.kg));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title="Impact" subtitle="Counted only from pickups that were actually collected." />

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat Icon={Scale} label="Food rescued" value={formatKg(s.kgRescued)} />
        <Stat Icon={Utensils} label="Meals (estimate)" value={s.mealsEstimate.toLocaleString()} />
        <Stat Icon={Leaf} label="CO₂e avoided (estimate)" value={formatKg(s.co2eKgEstimate)} />
        <Stat Icon={Truck} label="Pickups completed" value={String(s.collectedCount)} sub={`${s.activeReservations} upcoming`} />
      </dl>

      <div className="mt-8 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="card p-5" aria-labelledby="daily-heading">
          <h2 id="daily-heading" className="mb-4 font-semibold">
            Kilograms collected, last 7 days
          </h2>
          <div className="h-64" role="img" aria-label="Bar chart of kilograms collected per day">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.daily.map((d) => ({ ...d, day: weekday.format(new Date(`${d.date}T12:00:00Z`)) }))} margin={{ left: -16, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="currentColor" strokeOpacity={0.4} />
                <YAxis tick={{ fontSize: 12 }} stroke="currentColor" strokeOpacity={0.4} />
                <Tooltip formatter={(v) => [`${v} kg`, "Collected"]} cursor={{ fill: "rgba(45,156,100,0.08)" }} />
                <Bar isAnimationActive={!reduceMotion} dataKey="kg" fill="#2d9c64" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-5" aria-labelledby="category-heading">
          <h2 id="category-heading" className="mb-4 font-semibold">
            By category
          </h2>
          {s.byCategory.length === 0 ? (
            <p className="text-sm text-stone-500">Nothing collected yet.</p>
          ) : (
            <ul className="space-y-3">
              {[...s.byCategory]
                .sort((a, b) => b.kg - a.kg)
                .map((c) => (
                  <li key={c.category}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{CATEGORY_LABELS[c.category]}</span>
                      <span className="font-mono">{formatKg(c.kg)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${(c.kg / maxCategory) * 100}%` }} />
                    </div>
                  </li>
                ))}
            </ul>
          )}
          <p className="mt-6 flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
            <Users className="h-4 w-4" aria-hidden /> {s.donorCount} {s.donorCount === 1 ? "donor" : "donors"} with completed pickups
          </p>
        </section>
      </div>

      <section className="mt-8 rounded-2xl bg-stone-100 p-5 text-sm text-stone-600 dark:bg-stone-900 dark:text-stone-400">
        <h2 className="mb-1 font-semibold text-stone-800 dark:text-stone-200">How these numbers are worked out</h2>
        <p>
          Weights are what donors entered. Meals use the common convention of 1.2 lb ({KG_PER_MEAL} kg) of food per meal. CO₂e uses a
          rough factor of {CO2E_PER_KG} kg per kg of food kept out of landfill. Both are estimates, not measurements.
        </p>
      </section>
    </div>
  );
}

function Stat({ Icon, label, value, sub }: { Icon: typeof Leaf; label: string; value: string; sub?: string }) {
  return (
    <div className="card p-5">
      <Icon className="mb-3 h-5 w-5 text-brand-600" aria-hidden />
      <dt className="text-sm text-stone-500">{label}</dt>
      <dd className="font-mono text-3xl font-bold">{value}</dd>
      {sub && <p className="text-xs text-stone-500">{sub}</p>}
    </div>
  );
}
