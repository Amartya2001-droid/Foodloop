import { DIETARY_TAGS, FOOD_CATEGORIES, type DietaryTag, type FoodCategory, type NewListing, type StorageType } from "./types";

/** Raw form state: everything is a string until validated. */
export interface ListingFormState {
  title: string;
  description: string;
  category: FoodCategory | "";
  quantity: string;
  weightKg: string;
  dietaryTags: DietaryTag[];
  storage: StorageType;
  donorName: string;
  organizationId: string;
  address: string;
  lat: string;
  lng: string;
  pickupStart: string;
  pickupEnd: string;
  bestBefore: string;
  imageUrl?: string;
}

export type FormErrors = Partial<Record<keyof ListingFormState, string>>;

/** Downtown Halifax, used until the donor sets a location. */
export const DEFAULT_LOCATION = { lat: 44.6488, lng: -63.5752 };

/** Format a Date for a datetime-local input in the browser's time zone. */
export function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function emptyForm(now: Date = new Date()): ListingFormState {
  const inHours = (h: number) => toLocalInput(new Date(now.getTime() + h * 3_600_000));
  return {
    title: "",
    description: "",
    category: "",
    quantity: "",
    weightKg: "",
    dietaryTags: [],
    storage: "room",
    donorName: "",
    organizationId: "",
    address: "",
    lat: String(DEFAULT_LOCATION.lat),
    lng: String(DEFAULT_LOCATION.lng),
    pickupStart: inHours(0),
    pickupEnd: inHours(4),
    bestBefore: inHours(24),
  };
}

export function validateListingForm(
  form: ListingFormState,
  now: Date = new Date(),
): { errors: FormErrors; value?: NewListing } {
  const errors: FormErrors = {};
  const text = (key: "title" | "quantity" | "donorName" | "address", label: string, max: number) => {
    const v = form[key].trim();
    if (!v) errors[key] = `${label} is required.`;
    else if (v.length > max) errors[key] = `${label} must be ${max} characters or fewer.`;
    return v;
  };

  const title = text("title", "Title", 80);
  const quantity = text("quantity", "Quantity", 60);
  const donorName = text("donorName", "Donor name", 80);
  const address = text("address", "Pickup address", 160);
  const description = form.description.trim();
  if (description.length > 500) errors.description = "Description must be 500 characters or fewer.";

  if (!form.category || !FOOD_CATEGORIES.includes(form.category)) errors.category = "Choose a category.";

  const weightKg = Number(form.weightKg);
  if (form.weightKg.trim() === "" || !Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 2000) {
    errors.weightKg = "Enter an approximate weight between 0 and 2000 kg.";
  }

  const lat = Number(form.lat);
  const lng = Number(form.lng);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    errors.lat = "Set a valid map location.";
  }

  const parse = (key: "pickupStart" | "pickupEnd" | "bestBefore", label: string) => {
    const d = new Date(form[key]);
    if (!form[key] || Number.isNaN(d.getTime())) {
      errors[key] = `${label} is required.`;
      return undefined;
    }
    return d;
  };
  const start = parse("pickupStart", "Pickup start");
  const end = parse("pickupEnd", "Pickup end");
  const bestBefore = parse("bestBefore", "Best before");
  if (start && end && end <= start) errors.pickupEnd = "Pickup must end after it starts.";
  if (end && end <= now) errors.pickupEnd = errors.pickupEnd ?? "Pickup must end in the future.";
  if (bestBefore && bestBefore <= now) errors.bestBefore = "Best before must be in the future. Expired food can't be posted.";
  if (start && bestBefore && bestBefore <= start) errors.bestBefore = errors.bestBefore ?? "Best before must be after pickup starts.";

  const dietaryTags = form.dietaryTags.filter((t) => DIETARY_TAGS.includes(t));

  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    value: {
      title,
      description,
      category: form.category as FoodCategory,
      quantity,
      weightKg: Math.round(weightKg * 10) / 10,
      dietaryTags,
      storage: form.storage,
      imageUrl: form.imageUrl,
      donorName,
      organizationId: form.organizationId || undefined,
      address,
      lat,
      lng,
      pickupStart: start!.toISOString(),
      pickupEnd: end!.toISOString(),
      bestBefore: bestBefore!.toISOString(),
    },
  };
}
