import { ArrowLeft, Clock, ExternalLink, MapPin } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import ListingCard from "@/components/ListingCard";
import TemperatureChart from "@/components/TemperatureChart";
import { useStore } from "@/data/store";
import { summarizeFridge } from "@/domain/fridge";
import { CATEGORY_LABELS, ORGANIZATION_LABELS } from "@/domain/types";

export default function OrganizationDetailPage() {
  const { id = "" } = useParams();
  const { getOrganization, listings } = useStore();
  const org = getOrganization(id);

  if (!org) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Organization not found</h1>
        <Link to="/organizations" className="btn-primary mt-6">
          All organizations
        </Link>
      </div>
    );
  }

  const linked = listings.filter((l) => l.organizationId === org.id || l.reservation?.name === org.name);
  const fridge = org.sensor ? summarizeFridge(org.sensor) : undefined;
  const osm = `https://www.openstreetmap.org/?mlat=${org.lat}&mlon=${org.lng}#map=17/${org.lat}/${org.lng}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/organizations" className="btn-ghost -ml-3 mb-4">
        <ArrowLeft className="h-4 w-4" /> All organizations
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="card p-6">
          <p className="text-sm font-medium text-brand-700 dark:text-brand-300">{ORGANIZATION_LABELS[org.type]}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{org.name}</h1>
          <p className="mt-3 text-stone-600 dark:text-stone-300">{org.description}</p>
          <div className="mt-4 space-y-1 text-sm">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-stone-400" aria-hidden /> {org.address}
              <a href={osm} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-700 hover:underline dark:text-brand-300">
                Map <ExternalLink className="h-3 w-3" />
              </a>
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-stone-400" aria-hidden /> {org.hours}
            </p>
          </div>
          <h2 className="mt-6 text-sm font-semibold">Accepts</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {org.accepts.map((c) => (
              <span key={c} className="chip bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                {CATEGORY_LABELS[c]}
              </span>
            ))}
          </div>
        </section>
        {fridge?.latest && (
          <section className="card p-5" aria-labelledby="fridge-heading">
            <h2 id="fridge-heading" className="font-semibold">
              Fridge temperature
            </h2>
            <p className="mb-2 font-mono text-3xl font-bold">{fridge.latest.temperatureC.toFixed(1)} °C</p>
            <TemperatureChart readings={org.sensor!} />
          </section>
        )}
      </div>

      <h2 className="mb-4 mt-10 text-xl font-semibold">Linked donations ({linked.length})</h2>
      {linked.length === 0 ? (
        <p className="card p-6 text-sm text-stone-500">No donations linked yet.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {linked.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}
