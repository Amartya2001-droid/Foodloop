import { ArrowRight, HandHeart, MapPinned, PackagePlus, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import ListingCard from "@/components/ListingCard";
import { useStore } from "@/data/store";
import { summarizeImpact } from "@/domain/impact";
import { effectiveStatus } from "@/domain/lifecycle";
import { asset } from "@/lib/asset";
import { formatKg } from "@/lib/format";

const STEPS = [
  { Icon: PackagePlus, title: "Post surplus", text: "Cafés, grocers and neighbours list food they can't use, with a pickup window." },
  { Icon: ShieldCheck, title: "Check it's safe", text: "Best-before dates and fridge temperatures are checked against clear food-safety rules." },
  { Icon: MapPinned, title: "Find it nearby", text: "Browse a list or map of what's ready now around Halifax and Dartmouth." },
  { Icon: HandHeart, title: "Reserve and collect", text: "Book a pickup time, collect it, and the impact page counts what was saved." },
];

export default function HomePage() {
  const { listings } = useStore();
  const now = new Date();
  const available = listings.filter((l) => effectiveStatus(l, now) === "available");
  const impact = summarizeImpact(listings, now);

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img src={asset("images/hero.webp")} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-stone-950/90 via-stone-950/70 to-stone-950/20" />
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
          <p className="chip mb-5 bg-brand-500/20 text-brand-100 ring-1 ring-brand-300/40">Community food rescue · Halifax, NS</p>
          <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            Good food shouldn&apos;t end up in the bin.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-stone-200">
            FoodLoop connects surplus food from bakeries, grocers and kitchens with neighbours, food banks and community fridges
            that can use it today.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/food" className="btn-primary px-5 py-3 text-base">
              Find food <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/post" className="btn border border-white/40 px-5 py-3 text-base text-white hover:bg-white/10">
              Post surplus food
            </Link>
          </div>
          <dl className="mt-12 grid max-w-xl grid-cols-3 gap-4 text-white">
            <div>
              <dt className="text-sm text-stone-300">Available now</dt>
              <dd className="font-mono text-3xl font-bold">{available.length}</dd>
            </div>
            <div>
              <dt className="text-sm text-stone-300">Rescued this week</dt>
              <dd className="font-mono text-3xl font-bold">{formatKg(impact.daily.reduce((s, d) => s + d.kg, 0))}</dd>
            </div>
            <div>
              <dt className="text-sm text-stone-300">Meals (est.)</dt>
              <dd className="font-mono text-3xl font-bold">{impact.mealsEstimate}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold">How FoodLoop works</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ Icon, title, text }, i) => (
            <div key={title} className="card p-5">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="font-mono text-sm text-stone-400">0{i + 1}</span>
              </div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold">Ready for pickup</h2>
            <p className="text-stone-600 dark:text-stone-400">Closing soonest first</p>
          </div>
          <Link to="/food" className="btn-ghost">
            See all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...available]
            .sort((a, b) => a.pickupEnd.localeCompare(b.pickupEnd))
            .slice(0, 3)
            .map((l) => (
              <ListingCard key={l.id} listing={l} now={now} />
            ))}
        </div>
      </section>
    </>
  );
}
