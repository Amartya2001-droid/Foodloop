import { Search } from "lucide-react";
import clsx from "clsx";
import type { ListingFilters } from "@/domain/filters";
import { CATEGORY_LABELS, DIETARY_TAGS, FOOD_CATEGORIES, type DietaryTag } from "@/domain/types";

export default function FilterBar({ value, onChange }: { value: ListingFilters; onChange: (next: ListingFilters) => void }) {
  const toggleTag = (tag: DietaryTag) =>
    onChange({ ...value, dietary: value.dietary.includes(tag) ? value.dietary.filter((t) => t !== tag) : [...value.dietary, tag] });

  return (
    <div className="card mb-6 space-y-4 p-4">
      <div className="grid gap-3 md:grid-cols-[1fr_200px_220px]">
        <label className="relative">
          <span className="sr-only">Search food</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
          <input
            type="search"
            className="input pl-9"
            placeholder="Search food, donors or places"
            value={value.query}
            onChange={(e) => onChange({ ...value, query: e.target.value })}
          />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select
            className="input"
            value={value.category}
            onChange={(e) => onChange({ ...value, category: e.target.value as ListingFilters["category"] })}
          >
            <option value="all">All categories</option>
            {FOOD_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Sort by</span>
          <select className="input" value={value.sort} onChange={(e) => onChange({ ...value, sort: e.target.value as ListingFilters["sort"] })}>
            <option value="soonest">Pickup closes soonest</option>
            <option value="newest">Newest first</option>
            <option value="freshest">Most shelf life left</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Dietary needs">
        {DIETARY_TAGS.map((tag) => {
          const on = value.dietary.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={on}
              onClick={() => toggleTag(tag)}
              className={clsx(
                "chip border px-3 py-1 capitalize transition",
                on
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-stone-300 text-stone-600 hover:border-brand-500 dark:border-stone-700 dark:text-stone-300",
              )}
            >
              {tag}
            </button>
          );
        })}
      </div>
    </div>
  );
}
