import type { Listing, Reservation } from "./types";

export type EffectiveStatus = Listing["status"] | "expired";

export class LifecycleError extends Error {}

/** Available food whose pickup window or best-before has passed reads as expired. */
export function effectiveStatus(listing: Listing, now: Date = new Date()): EffectiveStatus {
  if (listing.status !== "available") return listing.status;
  const cutoff = Math.min(new Date(listing.pickupEnd).getTime(), new Date(listing.bestBefore).getTime());
  return now.getTime() > cutoff ? "expired" : "available";
}

export interface ReservationInput {
  name: string;
  contact: string;
  pickupAt: string;
  note?: string;
}

export function reserve(listing: Listing, input: ReservationInput, now: Date = new Date()): Listing {
  const status = effectiveStatus(listing, now);
  if (status !== "available") throw new LifecycleError(`This food is ${status} and can't be reserved.`);
  if (!input.name.trim()) throw new LifecycleError("Add your name so the donor knows who is coming.");
  if (!input.contact.trim()) throw new LifecycleError("Add a phone number or email for the donor.");

  const pickupAt = new Date(input.pickupAt);
  if (Number.isNaN(pickupAt.getTime())) throw new LifecycleError("Choose a pickup time.");
  if (pickupAt.getTime() < now.getTime()) throw new LifecycleError("Pickup time must be in the future.");
  const start = new Date(listing.pickupStart).getTime();
  const end = Math.min(new Date(listing.pickupEnd).getTime(), new Date(listing.bestBefore).getTime());
  if (pickupAt.getTime() < start || pickupAt.getTime() > end) {
    throw new LifecycleError("Pickup time must fall inside the donor's pickup window.");
  }

  const reservation: Reservation = {
    name: input.name.trim(),
    contact: input.contact.trim(),
    pickupAt: pickupAt.toISOString(),
    note: input.note?.trim() || undefined,
    reservedAt: now.toISOString(),
  };
  return { ...listing, status: "reserved", reservation };
}

export function cancelReservation(listing: Listing): Listing {
  if (listing.status !== "reserved") throw new LifecycleError("Only a reserved pickup can be cancelled.");
  return { ...listing, status: "available", reservation: undefined };
}

export function markCollected(listing: Listing, now: Date = new Date()): Listing {
  if (listing.status !== "reserved" || !listing.reservation) {
    throw new LifecycleError("Only a reserved pickup can be marked collected.");
  }
  return {
    ...listing,
    status: "collected",
    reservation: { ...listing.reservation, collectedAt: now.toISOString() },
  };
}
