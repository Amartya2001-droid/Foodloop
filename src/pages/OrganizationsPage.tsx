import { Clock, MapPin } from "lucide-react";
import clsx from "clsx";
import { useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import { useStore } from "@/data/store";
import { ORGANIZATION_LABELS, type OrganizationType } from "@/domain/types";

const TONE: Record<OrganizationType, string> = {
  food_bank: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-100",
  community_fridge: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-100",
  shelter: "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-100",
  grocer: "bg-lime-100 text-lime-800 dark:bg-lime-900/50 dark:text-lime-100",
  restaurant: "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-100",
};

export default function OrganizationsPage() {
  const { organizations, listings } = useStore();
  const [type, setType] = useState<OrganizationType | "all">("all");
  const types = [...new Set(organizations.map((o) => o.type))];
  const shown = organizations.filter((o) => type === "all" || o.type === type);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title="Organizations" subtitle="Food banks, community fridges and shelters that take donations." />
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by type">
        {(["all", ...types] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={type === t}
            onClick={() => setType(t)}
            className={clsx("chip border px-3 py-1", type === t ? "border-brand-600 bg-brand-600 text-white" : "border-stone-300 dark:border-stone-700")}
          >
            {t === "all" ? "All" : ORGANIZATION_LABELS[t]}
          </button>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {shown.map((o) => {
          const donations = listings.filter((l) => l.organizationId === o.id || l.reservation?.name === o.name).length;
          return (
            <Link key={o.id} to={`/organizations/${o.id}`} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="mb-2 flex items-start justify-between gap-3">
                <h2 className="text-lg font-semibold">{o.name}</h2>
                <span className={clsx("chip shrink-0", TONE[o.type])}>{ORGANIZATION_LABELS[o.type]}</span>
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-400">{o.description}</p>
              <div className="mt-4 space-y-1 text-sm text-stone-500">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden /> {o.address}
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" aria-hidden /> {o.hours}
                </p>
              </div>
              <p className="mt-3 text-xs font-medium text-brand-700 dark:text-brand-300">
                {donations} {donations === 1 ? "donation" : "donations"} linked on FoodLoop
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
