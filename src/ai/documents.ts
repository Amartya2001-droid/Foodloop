import { effectiveStatus } from "@/domain/lifecycle";
import { assessSafety } from "@/domain/safety";
import { CATEGORY_LABELS, ORGANIZATION_LABELS, STORAGE_LABELS, type Listing, type Organization } from "@/domain/types";
import { formatDateTime, formatWindow } from "@/lib/format";
import type { AiDocument } from "./client";

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** One plain-text line describing a listing, used for Rerank and for chat grounding. */
export function describeListing(l: Listing, now: Date = new Date()): string {
  const safety = assessSafety(l, now);
  const parts = [
    l.title,
    CATEGORY_LABELS[l.category],
    l.quantity,
    l.dietaryTags.length ? l.dietaryTags.join(", ") : undefined,
    STORAGE_LABELS[l.storage],
    `from ${l.donorName}`,
    `at ${l.address}`,
    `pickup ${formatWindow(l.pickupStart, l.pickupEnd)}`,
    `best before ${formatDateTime(l.bestBefore)}`,
    `safety: ${safety.level}`,
    l.description,
  ].filter(Boolean);
  return clip(parts.join(". "), 600);
}

/**
 * Ground the helper in what's really on FoodLoop right now: available
 * listings plus partner organizations, each with a stable id so the
 * model's citations can link back to the right page.
 */
export function buildDocuments(listings: Listing[], organizations: Organization[], now: Date = new Date()): AiDocument[] {
  const available = listings.filter((l) => effectiveStatus(l, now) === "available").slice(0, 30);
  return [
    ...available.map((l) => ({ id: l.id, data: { title: clip(l.title, 120), snippet: describeListing(l, now) } })),
    ...organizations.slice(0, 10).map((o) => ({
      id: o.id,
      data: {
        title: clip(o.name, 120),
        snippet: clip(`${ORGANIZATION_LABELS[o.type]} at ${o.address}. ${o.hours}. Accepts ${o.accepts.map((c) => CATEGORY_LABELS[c]).join(", ")}. ${o.description}`, 600),
      },
    })),
  ];
}
