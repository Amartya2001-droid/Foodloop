import { Apple, Beef, Coffee, Croissant, Milk, Package, Soup } from "lucide-react";
import type { FoodCategory } from "@/domain/types";

const ART: Record<FoodCategory, { Icon: typeof Apple; gradient: string }> = {
  produce: { Icon: Apple, gradient: "from-lime-200 to-emerald-300" },
  bakery: { Icon: Croissant, gradient: "from-amber-200 to-orange-300" },
  dairy: { Icon: Milk, gradient: "from-sky-100 to-sky-300" },
  prepared: { Icon: Soup, gradient: "from-orange-200 to-rose-300" },
  protein: { Icon: Beef, gradient: "from-rose-200 to-red-300" },
  pantry: { Icon: Package, gradient: "from-stone-200 to-amber-200" },
  beverages: { Icon: Coffee, gradient: "from-violet-200 to-fuchsia-200" },
};

/** Stand-in artwork for listings posted without a photo. */
export default function CategoryArt({ category }: { category: FoodCategory }) {
  const { Icon, gradient } = ART[category];
  return (
    <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${gradient}`}>
      <Icon className="h-14 w-14 text-stone-700/60" aria-hidden />
    </div>
  );
}
