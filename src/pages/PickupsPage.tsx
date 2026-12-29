import { CheckCircle2, Undo2 } from "lucide-react";
import { Link } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import { useStore } from "@/data/store";
import type { Listing } from "@/domain/types";
import { formatDateTime, formatKg, formatRelative } from "@/lib/format";

export default function PickupsPage() {
  const { listings, cancelReservation, markCollected } = useStore();
  const upcoming = listings
    .filter((l) => l.status === "reserved")
    .sort((a, b) => (a.reservation?.pickupAt ?? "").localeCompare(b.reservation?.pickupAt ?? ""));
  const done = listings
    .filter((l) => l.status === "collected")
    .sort((a, b) => (b.reservation?.collectedAt ?? "").localeCompare(a.reservation?.collectedAt ?? ""));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader title="Pickups" subtitle="Reserved food waiting to be collected, and what's already found a home." />

      <section aria-labelledby="upcoming-heading" className="mb-10">
        <h2 id="upcoming-heading" className="mb-3 text-lg font-semibold">
          Upcoming ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <p className="card p-6 text-sm text-stone-500">
            No reserved pickups. <Link to="/food" className="text-brand-700 underline">Find food</Link> to reserve one.
          </p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((l) => (
              <PickupRow key={l.id} listing={l}>
                <button type="button" className="btn-secondary" onClick={() => cancelReservation(l.id)} aria-label={`Cancel pickup of ${l.title}`}>
                  <Undo2 className="h-4 w-4" /> Cancel
                </button>
                <button type="button" className="btn-primary" onClick={() => markCollected(l.id)} aria-label={`Mark ${l.title} collected`}>
                  <CheckCircle2 className="h-4 w-4" /> Collected
                </button>
              </PickupRow>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="done-heading">
        <h2 id="done-heading" className="mb-3 text-lg font-semibold">
          Collected ({done.length})
        </h2>
        <ul className="space-y-3">
          {done.map((l) => (
            <PickupRow key={l.id} listing={l}>
              <span className="chip bg-brand-100 text-brand-800 dark:bg-brand-900/50 dark:text-brand-100">
                {formatKg(l.weightKg)} rescued
              </span>
            </PickupRow>
          ))}
        </ul>
      </section>
    </div>
  );
}

function PickupRow({ listing, children }: { listing: Listing; children: React.ReactNode }) {
  const r = listing.reservation!;
  const when = r.collectedAt ? `Collected ${formatRelative(r.collectedAt)}` : `Pickup ${formatDateTime(r.pickupAt)}`;
  return (
    <li className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <Link to={`/food/${listing.id}`} className="font-semibold hover:text-brand-700">
          {listing.title}
        </Link>
        <p className="text-sm text-stone-500">
          {listing.donorName} → {r.name} · {when}
        </p>
        <p className="text-xs text-stone-500">
          Contact: {r.contact}
          {r.note ? ` · “${r.note}”` : ""}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </li>
  );
}
