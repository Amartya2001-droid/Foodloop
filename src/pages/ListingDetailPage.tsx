import { ArrowLeft, Clock, ExternalLink, MapPin, Package, Snowflake, User } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import CategoryArt from "@/components/CategoryArt";
import ReadingsPanel from "@/components/ReadingsPanel";
import RecipeIdeas from "@/components/RecipeIdeas";
import ReserveForm from "@/components/ReserveForm";
import SafetyPanel from "@/components/SafetyPanel";
import { useStore } from "@/data/store";
import { effectiveStatus } from "@/domain/lifecycle";
import { assessSafety } from "@/domain/safety";
import { CATEGORY_LABELS, STORAGE_LABELS } from "@/domain/types";
import { asset } from "@/lib/asset";
import { formatDateTime, formatKg, formatWindow } from "@/lib/format";

export default function ListingDetailPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const { listings, getListing, getOrganization, reserveListing, recordReading } = useStore();
  const listing = getListing(id);

  if (!listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Listing not found</h1>
        <p className="mt-2 text-stone-500">It may have been removed or the demo was reset.</p>
        <Link to="/food" className="btn-primary mt-6">
          Back to food
        </Link>
      </div>
    );
  }

  const now = new Date();
  const status = effectiveStatus(listing, now);
  const safety = assessSafety(listing, now);
  const org = listing.organizationId ? getOrganization(listing.organizationId) : undefined;
  const osm = `https://www.openstreetmap.org/?mlat=${listing.lat}&mlon=${listing.lng}#map=17/${listing.lat}/${listing.lng}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/food" className="btn-ghost -ml-3 mb-4">
        <ArrowLeft className="h-4 w-4" /> All food
      </Link>

      {(location.state as { posted?: boolean } | null)?.posted && (
        <p role="status" className="mb-6 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 dark:bg-brand-900/40 dark:text-brand-100">
          Your listing is live. Thanks for keeping good food in the loop!
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="aspect-[16/9] bg-stone-100 dark:bg-stone-800">
              {listing.imageUrl ? <img src={asset(listing.imageUrl)} alt={listing.title} className="h-full w-full object-cover" /> : <CategoryArt category={listing.category} />}
            </div>
            <div className="space-y-4 p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200">{CATEGORY_LABELS[listing.category]}</span>
                {listing.dietaryTags.map((t) => (
                  <span key={t} className="chip bg-brand-50 capitalize text-brand-800 dark:bg-brand-900/40 dark:text-brand-100">
                    {t}
                  </span>
                ))}
              </div>
              <h1 className="text-3xl font-bold tracking-tight">{listing.title}</h1>
              {listing.description && <p className="text-stone-600 dark:text-stone-300">{listing.description}</p>}
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <Info Icon={Package} label="Quantity" value={`${listing.quantity} (≈${formatKg(listing.weightKg)})`} />
                <Info Icon={Snowflake} label="Storage" value={STORAGE_LABELS[listing.storage]} />
                <Info Icon={User} label="Donor" value={org ? `${listing.donorName} via ${org.name}` : listing.donorName} />
                <Info Icon={Clock} label="Pickup window" value={formatWindow(listing.pickupStart, listing.pickupEnd)} />
                <Info Icon={Clock} label="Best before" value={formatDateTime(listing.bestBefore)} />
                <div className="flex gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" aria-hidden />
                  <div>
                    <dt className="text-stone-500">Address</dt>
                    <dd>
                      {listing.address}{" "}
                      <a href={osm} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-700 hover:underline dark:text-brand-300">
                        Map <ExternalLink className="h-3 w-3" />
                      </a>
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </div>
          {status !== "collected" && status !== "expired" && safety.level !== "unsafe" && (
            <RecipeIdeas listing={listing} nearby={listings.filter((l) => effectiveStatus(l, now) === "available")} />
          )}
          {listing.storage !== "room" && status !== "collected" && (
            <ReadingsPanel listing={listing} onRecord={(t, h) => recordReading(listing.id, t, h)} />
          )}
        </div>

        <aside className="space-y-6">
          <SafetyPanel assessment={safety} />
          {status === "available" ? (
            <ReserveForm listing={listing} onReserve={(input) => reserveListing(listing.id, input)} />
          ) : (
            <div className="card p-5">
              <h2 className="font-semibold">
                {status === "reserved" ? "Reserved" : status === "collected" ? "Already collected" : "No longer available"}
              </h2>
              <p className="mt-1 text-sm text-stone-500">
                {status === "reserved" && listing.reservation
                  ? `Pickup booked for ${formatDateTime(listing.reservation.pickupAt)}.`
                  : status === "collected"
                    ? "This food found a new home."
                    : "The pickup window or best-before has passed."}
              </p>
              <Link to="/pickups" className="btn-secondary mt-4 w-full">
                View pickups
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Info({ Icon, label, value }: { Icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" aria-hidden />
      <div>
        <dt className="text-stone-500">{label}</dt>
        <dd>{value}</dd>
      </div>
    </div>
  );
}
