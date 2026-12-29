import { Clock, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { effectiveStatus } from "@/domain/lifecycle";
import { assessSafety } from "@/domain/safety";
import { CATEGORY_LABELS, type Listing } from "@/domain/types";
import { asset } from "@/lib/asset";
import { formatWindow } from "@/lib/format";
import CategoryArt from "./CategoryArt";
import SafetyBadge from "./SafetyBadge";

const STATUS_LABEL = { reserved: "Reserved", collected: "Collected", expired: "Expired" } as const;

export default function ListingCard({ listing, now = new Date() }: { listing: Listing; now?: Date }) {
  const status = effectiveStatus(listing, now);
  const safety = assessSafety(listing, now);

  return (
    <Link
      to={`/food/${listing.id}`}
      className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg"
      aria-label={listing.title}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-stone-100 dark:bg-stone-800">
        {listing.imageUrl ? (
          <img src={asset(listing.imageUrl)} alt="" className="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" />
        ) : (
          <CategoryArt category={listing.category} />
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          <span className="chip bg-white/90 text-stone-800 shadow">{CATEGORY_LABELS[listing.category]}</span>
        </div>
        <div className="absolute right-3 top-3">
          {status === "available" ? (
            <SafetyBadge level={safety.level} className="shadow" />
          ) : (
            <span className="chip bg-stone-900/80 text-white">{STATUS_LABEL[status]}</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="font-semibold leading-tight group-hover:text-brand-700 dark:group-hover:text-brand-300">{listing.title}</h3>
          <p className="text-sm text-stone-500">
            {listing.quantity} · {listing.donorName}
          </p>
        </div>

        <div className="mt-auto space-y-1.5 text-sm text-stone-600 dark:text-stone-400">
          <p className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden /> <span className="truncate">{listing.address}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 shrink-0" aria-hidden /> {formatWindow(listing.pickupStart, listing.pickupEnd)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${safety.shelfLifePercent}%` }} />
          </div>
          <span className="font-mono text-xs text-stone-500">{safety.shelfLifePercent}% shelf life</span>
        </div>
      </div>
    </Link>
  );
}
