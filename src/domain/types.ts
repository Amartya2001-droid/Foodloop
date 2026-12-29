export const FOOD_CATEGORIES = [
  "produce",
  "bakery",
  "dairy",
  "prepared",
  "protein",
  "pantry",
  "beverages",
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<FoodCategory, string> = {
  produce: "Fruit & veg",
  bakery: "Bakery",
  dairy: "Dairy & eggs",
  prepared: "Prepared meals",
  protein: "Meat & fish",
  pantry: "Pantry",
  beverages: "Drinks",
};

export const DIETARY_TAGS = [
  "vegetarian",
  "vegan",
  "gluten-free",
  "dairy-free",
  "nut-free",
  "halal",
] as const;
export type DietaryTag = (typeof DIETARY_TAGS)[number];

export type StorageType = "fridge" | "freezer" | "room";

export const STORAGE_LABELS: Record<StorageType, string> = {
  fridge: "Refrigerated",
  freezer: "Frozen",
  room: "Room temperature",
};

/** Stored lifecycle state. "expired" is derived at read time, never stored. */
export type ListingStatus = "available" | "reserved" | "collected";

export interface SensorReading {
  id: string;
  temperatureC: number;
  /** Relative humidity, 0–100. */
  humidity: number;
  recordedAt: string;
}

export interface Reservation {
  name: string;
  contact: string;
  pickupAt: string;
  note?: string;
  reservedAt: string;
  collectedAt?: string;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  category: FoodCategory;
  /** Human-friendly amount, e.g. "12 loaves". */
  quantity: string;
  /** Approximate weight, used for impact estimates. */
  weightKg: number;
  dietaryTags: DietaryTag[];
  storage: StorageType;
  imageUrl?: string;
  donorName: string;
  organizationId?: string;
  address: string;
  lat: number;
  lng: number;
  pickupStart: string;
  pickupEnd: string;
  bestBefore: string;
  status: ListingStatus;
  reservation?: Reservation;
  readings: SensorReading[];
  createdAt: string;
}

export type NewListing = Omit<Listing, "id" | "status" | "reservation" | "readings" | "createdAt">;

export type OrganizationType = "food_bank" | "community_fridge" | "shelter" | "grocer" | "restaurant";

export const ORGANIZATION_LABELS: Record<OrganizationType, string> = {
  food_bank: "Food bank",
  community_fridge: "Community fridge",
  shelter: "Shelter",
  grocer: "Grocer",
  restaurant: "Restaurant",
};

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  description: string;
  address: string;
  lat: number;
  lng: number;
  hours: string;
  accepts: FoodCategory[];
  /** Readings from a fridge sensor, oldest first. */
  sensor?: SensorReading[];
}
