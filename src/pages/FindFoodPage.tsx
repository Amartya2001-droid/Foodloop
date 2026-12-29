import { useState } from "react";
import { Link } from "react-router-dom";
import { PlusCircle } from "lucide-react";
import FilterBar from "@/components/FilterBar";
import ListingCard from "@/components/ListingCard";
import PageHeader from "@/components/PageHeader";
import { useStore } from "@/data/store";
import { DEFAULT_FILTERS, filterListings } from "@/domain/filters";
import { effectiveStatus } from "@/domain/lifecycle";

export default function FindFoodPage() {
  const { listings } = useStore();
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
      <FilterBar value={filters} onChange={setFilters} />
      {shown.length === 0 ? (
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
