import { ChefHat, Clock, Sparkles } from "lucide-react";
import { useState } from "react";
import { aiRecipes, type AiRecipe } from "@/ai/client";
import { useAiEnabled } from "@/ai/useAi";
import type { Listing } from "@/domain/types";

/** Cohere Command A turns a listing (plus what else is nearby) into three simple recipes. Hidden when AI is off. */
export default function RecipeIdeas({ listing, nearby }: { listing: Listing; nearby: Listing[] }) {
  const ai = useAiEnabled();
  const [recipes, setRecipes] = useState<AiRecipe[]>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (!ai) return null;

  const suggest = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const others = nearby.filter((l) => l.id !== listing.id).slice(0, 8).map((l) => `${l.title} (${l.quantity})`);
      setRecipes(await aiRecipes(`${listing.title} (${listing.quantity})`, others));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't get recipe ideas right now.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card p-5" aria-labelledby="recipes-heading">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="recipes-heading" className="flex items-center gap-2 font-semibold">
          <ChefHat className="h-4 w-4" aria-hidden /> Recipe ideas
        </h2>
        <span className="chip bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100">
          <Sparkles className="h-3 w-3" aria-hidden /> Cohere
        </span>
      </div>
      {!recipes && (
        <>
          <p className="mb-3 text-sm text-stone-600 dark:text-stone-400">Get three simple ways to use this, combined with other food available nearby.</p>
          <button type="button" className="btn-secondary" onClick={() => void suggest()} disabled={busy}>
            {busy ? "Thinking up recipes…" : "Suggest recipes"}
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
      {recipes && (
        <div className="grid gap-4 md:grid-cols-3">
          {recipes.map((r) => (
            <article key={r.title} className="rounded-xl bg-stone-50 p-4 dark:bg-stone-800/60">
              <h3 className="font-semibold">{r.title}</h3>
              {r.minutes > 0 && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-500">
                  <Clock className="h-3 w-3" aria-hidden /> About {r.minutes} min
                </p>
              )}
              {r.uses.length > 0 && <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">Uses: {r.uses.join(", ")}</p>}
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm">
                {r.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-stone-500">AI-generated ideas. Check ingredients for allergies and follow the safety check above.</p>
    </section>
  );
}
