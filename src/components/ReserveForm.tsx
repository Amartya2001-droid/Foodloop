import { useState, type FormEvent } from "react";
import { toLocalInput } from "@/domain/listingForm";
import type { Listing } from "@/domain/types";
import Field from "./Field";

export default function ReserveForm({ listing, onReserve }: { listing: Listing; onReserve: (input: { name: string; contact: string; pickupAt: string; note?: string }) => void }) {
  // Round up to the next whole minute: datetime-local inputs drop seconds.
  const earliest = Math.max(Date.now() + 15 * 60_000, new Date(listing.pickupStart).getTime());
  const firstSlot = new Date(Math.ceil(earliest / 60_000) * 60_000);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [pickupAt, setPickupAt] = useState(toLocalInput(firstSlot));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    try {
      onReserve({ name, contact, pickupAt: new Date(pickupAt).toISOString(), note });
      setError(undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't reserve this food.");
    }
  };

  return (
    <form onSubmit={submit} noValidate className="card space-y-4 p-5" aria-labelledby="reserve-heading">
      <h2 id="reserve-heading" className="font-semibold">
        Reserve a pickup
      </h2>
      <Field label="Your name or organization" htmlFor="res-name">
        <input id="res-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Phone or email" htmlFor="res-contact" hint="Only shown to the donor on the Pickups page.">
        <input id="res-contact" className="input" value={contact} onChange={(e) => setContact(e.target.value)} />
      </Field>
      <Field label="Pickup time" htmlFor="res-time">
        <input id="res-time" type="datetime-local" className="input" value={pickupAt} onChange={(e) => setPickupAt(e.target.value)} />
      </Field>
      <Field label="Note for the donor (optional)" htmlFor="res-note">
        <textarea id="res-note" rows={2} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {error && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary w-full">
        Reserve
      </button>
    </form>
  );
}
