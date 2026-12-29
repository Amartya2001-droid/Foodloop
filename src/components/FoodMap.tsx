import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { Link } from "react-router-dom";
import { ORGANIZATION_LABELS, type Listing, type Organization } from "@/domain/types";
import { DEFAULT_LOCATION } from "@/domain/listingForm";
import { formatWindow } from "@/lib/format";

/** OpenStreetMap tiles: free to use with attribution, no API key needed. */
export default function FoodMap({ listings, organizations }: { listings: Listing[]; organizations: Organization[] }) {
  return (
    <div className="card overflow-hidden">
      <MapContainer center={[DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng]} zoom={13} scrollWheelZoom={false} className="h-[520px] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {organizations.map((o) => (
          <CircleMarker key={o.id} center={[o.lat, o.lng]} radius={9} pathOptions={{ color: "#0369a1", fillColor: "#38bdf8", fillOpacity: 0.85 }}>
            <Popup>
              <strong>{o.name}</strong>
              <br />
              {ORGANIZATION_LABELS[o.type]} · {o.hours}
              <br />
              <Link to={`/organizations/${o.id}`}>View details</Link>
            </Popup>
          </CircleMarker>
        ))}
        {listings.map((l) => (
          <CircleMarker key={l.id} center={[l.lat, l.lng]} radius={11} pathOptions={{ color: "#1a6442", fillColor: "#2d9c64", fillOpacity: 0.9 }}>
            <Popup>
              <strong>{l.title}</strong>
              <br />
              {l.quantity} · {l.donorName}
              <br />
              {formatWindow(l.pickupStart, l.pickupEnd)}
              <br />
              <Link to={`/food/${l.id}`}>Reserve</Link>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      <div className="flex flex-wrap gap-4 border-t border-stone-200 px-4 py-2 text-xs text-stone-500 dark:border-stone-800">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-brand-500" /> Food ready for pickup
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-sky-400" /> Food banks, fridges and shelters
        </span>
      </div>
    </div>
  );
}
