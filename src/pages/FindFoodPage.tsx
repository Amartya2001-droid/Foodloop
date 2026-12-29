import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { LayoutGrid, Map as MapIcon, PlusCircle } from "lucide-react";
import FilterBar from "@/components/FilterBar";
import ListingCard from "@/components/ListingCard";
import PageHeader from "@/components/PageHeader";
import SmartSearch from "@/components/SmartSearch";
import { useStore } from "@/data/store";
import { DEFAULT_FILTERS, filterListings } from "@/domain/filters";
import { effectiveStatus } from "@/domain/lifecycle";

// Leaflet is only loaded when someone opens the map.
const FoodMap = lazy(() => import("@/components/FoodMap"));

export default function FindFoodPage() {
  const { listings, organizations } = useStore();
  const [view, setView] = useState<"list" | "map">("list");
  const now = new Date();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const available = listings.filter((l) => effectiveStatus(l, now) === "available");
  const shown = filterListings(available, filters, now);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Find food"
        subtitle={`${available.length} ${available.length === 1 ? "listing" : "listings"} ready for pickup near Halifax`}
        actions={
          <Link to="/post" className="btn-primary">
            <PlusCircle className="h-4 w-4" /> Post food
          </Link>
        }
      />
      <SmartSearch listings={available} />
      <FilterBar value={filters} onChange={setFilters} />
      <div className="mb-4 inline-flex rounded-xl border border-stone-200 p-1 dark:border-stone-800" role="tablist" aria-label="View">
        {([
          ["list", "List", LayoutGrid],
          ["map", "Map", MapIcon],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={view === key}
            onClick={() => setView(key)}
            className={clsx("btn px-3 py-1.5", view === key ? "bg-brand-600 text-white" : "text-stone-600 dark:text-stone-300")}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      {view === "map" ? (
        <Suspense fallback={<div className="card h-[520px] animate-pulse" />}>
          <FoodMap listings={shown} organizations={organizations} />
        </Suspense>
      ) : shown.length === 0 ? (
        <div className="card p-12 text-center text-stone-500">
          {available.length === 0 ? "No food is available right now. Check back soon." : "Nothing matches those filters."}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((l) => (
            <ListingCard key={l.id} listing={l} now={now} />
          ))}
        </div>
      )}
    </div>
  );
}
