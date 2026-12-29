import { summarizeImpact } from "./impact";
import { effectiveStatus } from "./lifecycle";
import { FRIDGE_MAX_C } from "./safety";
import { CATEGORY_LABELS, FOOD_CATEGORIES, type Listing, type Organization } from "./types";

export interface AssistantContext {
  listings: Listing[];
  organizations: Organization[];
  now?: Date;
}

export interface AssistantReply {
  text: string;
  /** Optional in-app link to follow up. */
  link?: { to: string; label: string };
}

interface Intent {
  id: string;
  keywords: RegExp;
  answer: (ctx: AssistantContext, message: string) => AssistantReply;
}

const has = (pattern: string) => new RegExp(`\\b(${pattern})`, "i");

const INTENTS: Intent[] = [
  {
    id: "greeting",
    keywords: /^\s*(hi|hello|hey|good (morning|afternoon|evening))\b/i,
    answer: () => ({ text: "Hi! I can help you find food, post a donation, or check food-safety basics. What do you need?" }),
  },
  {
    id: "post",
    keywords: has("post|donate|give|list|surplus|leftover"),
    answer: () => ({
      text: "To donate, open Post food, add what it is, roughly how much it weighs, where to pick it up and the pickup window. Add a photo if you can. It shows up on the map straight away.",
      link: { to: "/post", label: "Post food" },
    }),
  },
  {
    id: "temperature",
    keywords: has("temp|fridge|cold|warm|degree|freez|danger zone"),
    answer: () => ({
      text: `Keep chilled food at ${FRIDGE_MAX_C} °C or colder and frozen food at -18 °C or colder. Perishable food shouldn't spend more than 2 hours between 4 °C and 60 °C. If it has, throw it out.`,
      link: { to: "/monitor", label: "Fridge monitor" },
    }),
  },
  {
    id: "safety",
    keywords: has("safe|expire|best before|use by|spoil|allerg|sick"),
    answer: () => ({
      text: "Every listing has a safety check that looks at its best-before date, how it's stored and any temperature readings, and tells you why. Always check allergens with the donor, and when in doubt, leave it out.",
    }),
  },
  {
    id: "reserve",
    keywords: has("reserve|claim|pick ?up|collect|book"),
    answer: () => ({
      text: "Open a listing and fill in Reserve a pickup with your name, a contact and a time inside the donor's window. Your pickup then appears on the Pickups page, where it's marked collected once you have it.",
      link: { to: "/pickups", label: "Pickups" },
    }),
  },
  {
    id: "impact",
    keywords: has("impact|how much|saved|rescued|meals|co2|carbon"),
    answer: ({ listings, now }) => {
      const s = summarizeImpact(listings, now);
      return {
        text: `So far ${s.kgRescued} kg of food has been collected through FoodLoop, roughly ${s.mealsEstimate} meals. That's an estimate based on 1.2 lb per meal.`,
        link: { to: "/impact", label: "See impact" },
      };
    },
  },
  {
    id: "places",
    keywords: has("food bank|fridge near|shelter|where can|organi[sz]ation|drop ?off"),
    answer: ({ organizations }) => ({
      text: `There are ${organizations.length} partner places: ${organizations.map((o) => o.name).join(", ")}.`,
      link: { to: "/organizations", label: "Organizations" },
    }),
  },
  {
    id: "find",
    keywords: has("find|available|hungry|need food|what.s there|anything|browse"),
    answer: ({ listings, now = new Date() }, message) => {
      const available = listings.filter((l) => effectiveStatus(l, now) === "available");
      const category = FOOD_CATEGORIES.find((c) => message.toLowerCase().includes(c) || message.toLowerCase().includes(CATEGORY_LABELS[c].toLowerCase()));
      const pool = category ? available.filter((l) => l.category === category) : available;
      if (pool.length === 0) return { text: "Nothing matching is available right now. New food is posted through the day, so check back soon.", link: { to: "/food", label: "Find food" } };
      const names = pool.slice(0, 3).map((l) => `${l.title} (${l.donorName})`).join("; ");
      return { text: `${pool.length} ${pool.length === 1 ? "listing is" : "listings are"} ready now, including: ${names}.`, link: { to: "/food", label: "Find food" } };
    },
  },
];

export const FALLBACK =
  "I'm a simple helper that answers questions about using FoodLoop and food safety basics. Try asking how to post food, how to reserve a pickup, or what's available.";

/** Rule-based helper: keyword intents answered from the app's own data. No external AI service. */
export function answer(message: string, ctx: AssistantContext): AssistantReply {
  const text = message.trim();
  if (!text) return { text: FALLBACK };
  const ordered = [...INTENTS].sort((a, b) => (a.id === "find" ? 1 : b.id === "find" ? -1 : 0));
  const intent = ordered.find((i) => i.keywords.test(text));
  return intent ? intent.answer(ctx, text) : { text: FALLBACK };
}

export const SUGGESTIONS = ["What's available now?", "How do I post food?", "How cold should a fridge be?", "How much food has been saved?"];
