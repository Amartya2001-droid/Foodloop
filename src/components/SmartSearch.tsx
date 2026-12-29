import { Sparkles, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { smartSearch, type SmartSearchResult } from "@/ai/smartSearch";
import { useAiEnabled } from "@/ai/useAi";
import type { Listing } from "@/domain/types";
import { formatWindow } from "@/lib/format";

const EXAMPLES = ["Vegan lunch for a group", "Something for kids' breakfast", "Food that keeps for a week"];

/** Plain-language search over what's available, ranked by Cohere Rerank when it's on. */
export default function SmartSearch({ listings }: { listings: Listing[] }) {
  const ai = useAiEnabled();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SmartSearchResult & { query: string }>();

  const run = async (q: string) => {
    if (!q.trim()) return;
    setQuery(q);
    setBusy(true);
    try {
      setResult({ ...(await smartSearch(q, listings, Boolean(ai))), query: q });
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(query);
  };

  return (
    <section className="card mb-6 p-4" aria-labelledby="smart-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="smart-heading" className="flex items-center gap-2 font-semibold">
          <Sparkles className="h-4 w-4 text-brand-600" aria-hidden /> Describe what you need
        </h2>
        <span className="text-xs text-stone-500">{ai ? "Ranked by Cohere Rerank" : "Keyword matching (AI off)"}</span>
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Describe what you need</span>
          <input className="input" value={query} maxLength={300} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. a vegan dinner for 20 people tonight" />
        </label>
        <button type="submit" className="btn-primary" disabled={busy || !query.trim()}>
          {busy ? "Matching…" : "Find matches"}
        </button>
      </form>
      {!result && (
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <button key={e} type="button" className="chip border border-stone-300 hover:border-brand-500 dark:border-stone-700" onClick={() => void run(e)}>
              {e}
            </button>
          ))}
        </div>
      )}
      {result && (
        <div className="mt-4" aria-live="polite">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium">
              {result.matches.length ? `Best matches for “${result.query}”` : `No good matches for “${result.query}” right now.`}
            </p>
            <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => setResult(undefined)}>
              <X className="h-3.5 w-3.5" /> Clear
            </button>
          </div>
          <ol className="space-y-2">
            {result.matches.map(({ listing, score }) => (
              <li key={listing.id}>
                <Link to={`/food/${listing.id}`} className="flex items-center gap-3 rounded-xl border border-stone-200 p-3 transition hover:border-brand-500 dark:border-stone-800">
                  <span className="w-12 shrink-0 text-center font-mono text-sm font-bold text-brand-700 dark:text-brand-300" title={result.engine === "cohere" ? "Cohere relevance" : "Share of your words matched"}>
                    {Math.round(score * 100)}%
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{listing.title}</span>
                    <span className="block truncate text-xs text-stone-500">
                      {listing.quantity} · {listing.donorName} · {formatWindow(listing.pickupStart, listing.pickupEnd)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
