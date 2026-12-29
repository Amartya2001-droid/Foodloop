import { Droplets, Thermometer } from "lucide-react";
import clsx from "clsx";
import { Link } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import TemperatureChart from "@/components/TemperatureChart";
import { useStore } from "@/data/store";
import { summarizeFridge, type FridgeStatus } from "@/domain/fridge";
import { formatRelative } from "@/lib/format";

const STATUS: Record<FridgeStatus, { label: string; className: string }> = {
  ok: { label: "Holding temperature", className: "bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-100" },
  warm: { label: "Running warm", className: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-100" },
  offline: { label: "Sensor offline", className: "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-200" },
  "no-data": { label: "No sensor", className: "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-200" },
};

export default function MonitorPage() {
  const { organizations } = useStore();
  const now = new Date();
  const monitored = organizations.filter((o) => o.sensor && o.sensor.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title="Fridge monitor" subtitle="Last 24 hours from partner fridge sensors. Food should stay at 4 °C or colder." />
      <p className="mb-6 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:bg-sky-950/50 dark:text-sky-100">
        These readings are demo data. Real sensors could post to the same format; see the README for the data shape.
      </p>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {monitored.map((o) => {
          const s = summarizeFridge(o.sensor, now);
          return (
            <article key={o.id} className="card p-5" aria-label={o.name}>
              <div className="mb-4 flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold">
                    <Link to={`/organizations/${o.id}`} className="hover:text-brand-700">
                      {o.name}
                    </Link>
                  </h2>
                  <p className="text-xs text-stone-500">{s.latest ? `Updated ${formatRelative(s.latest.recordedAt, now)}` : "No readings"}</p>
                </div>
                <span className={clsx("chip", STATUS[s.status].className)}>{STATUS[s.status].label}</span>
              </div>
              {s.latest && (
                <div className="mb-4 grid grid-cols-3 gap-2 text-center">
                  <Stat Icon={Thermometer} label="Now" value={`${s.latest.temperatureC.toFixed(1)}°`} />
                  <Stat Icon={Droplets} label="Humidity" value={`${s.latest.humidity}%`} />
                  <Stat Icon={Thermometer} label="24 h range" value={`${s.minC?.toFixed(1)}–${s.maxC?.toFixed(1)}°`} />
                </div>
              )}
              <TemperatureChart readings={o.sensor!} />
              <p className="mt-2 text-xs text-stone-500">
                {s.warmMinutes24h > 0 ? `Above 4 °C for about ${s.warmMinutes24h} min in the last day.` : "Stayed at or below 4 °C all day."}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ Icon, label, value }: { Icon: typeof Thermometer; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-stone-50 p-2 dark:bg-stone-800/60">
      <Icon className="mx-auto h-4 w-4 text-stone-400" aria-hidden />
      <p className="font-mono text-lg font-bold">{value}</p>
      <p className="text-xs text-stone-500">{label}</p>
    </div>
  );
}
