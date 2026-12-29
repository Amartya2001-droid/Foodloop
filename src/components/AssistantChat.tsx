import { MessageCircle, Send, Sparkles, X } from "lucide-react";
import clsx from "clsx";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { citedSources, splitCitations } from "@/ai/citations";
import { aiChat, type AiCitation } from "@/ai/client";
import { buildDocuments } from "@/ai/documents";
import { useAiEnabled } from "@/ai/useAi";
import { useStore } from "@/data/store";
import { answer, SUGGESTIONS } from "@/domain/assistant";

interface Message {
  from: "you" | "helper";
  text: string;
  link?: { to: string; label: string };
  citations?: AiCitation[];
  note?: string;
}

const GREETING = "Hi, I'm the FoodLoop helper. Ask me about finding or posting food, pickups or food safety.";

export default function AssistantChat() {
  const { listings, organizations, getListing, getOrganization } = useStore();
  const ai = useAiEnabled();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ from: "helper", text: GREETING }]);
  const endRef = useRef<HTMLDivElement>(null);

  // Braces matter: newer browsers return a Promise from scrollIntoView, and
  // React would try to call it as the effect's cleanup.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, open, busy]);

  const sourceLink = (id: string) => {
    const listing = getListing(id);
    if (listing) return { to: `/food/${id}`, label: listing.title };
    const org = getOrganization(id);
    if (org) return { to: `/organizations/${id}`, label: org.name };
    return undefined;
  };

  const local = (text: string, note?: string): Message => {
    const reply = answer(text, { listings, organizations });
    return { from: "helper", text: reply.text, link: reply.link, note };
  };

  const ask = async (text: string) => {
    if (!text.trim() || busy) return;
    const history = [...messages, { from: "you" as const, text }];
    setMessages(history);
    setDraft("");
    if (!ai) {
      setMessages([...history, local(text)]);
      return;
    }
    setBusy(true);
    try {
      const turns = history
        .filter((m, i) => !(i === 0 && m.text === GREETING))
        .map((m) => ({ role: m.from === "you" ? ("user" as const) : ("assistant" as const), content: m.text }));
      const reply = await aiChat(turns, buildDocuments(listings, organizations));
      setMessages([...history, { from: "helper", text: reply.text, citations: reply.citations }]);
    } catch {
      setMessages([...history, local(text, "Cohere couldn't answer just now, so this is a built-in answer.")]);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(draft);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg transition hover:bg-brand-700"
        aria-label={open ? "Close helper" : "Open helper"}
        aria-expanded={open}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {open && (
        <section
          role="dialog"
          aria-label="FoodLoop helper"
          className="card fixed bottom-24 right-5 z-50 flex h-[min(560px,72vh)] w-[min(400px,calc(100vw-2.5rem))] flex-col overflow-hidden"
        >
          <header className="border-b border-stone-200 bg-brand-600 px-4 py-3 text-white dark:border-stone-800">
            <h2 className="flex items-center gap-2 font-semibold">
              FoodLoop helper
              {ai && (
                <span className="chip bg-white/15 text-white">
                  <Sparkles className="h-3 w-3" aria-hidden /> Cohere
                </span>
              )}
            </h2>
            <p className="text-xs text-brand-100">
              {ai
                ? "Powered by Cohere Command A. Answers cite the live listings they use."
                : "Answers from FoodLoop's own data and food-safety basics."}
            </p>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite" aria-busy={busy}>
            {messages.map((m, i) => (
              <div key={i} className={clsx("flex", m.from === "you" ? "justify-end" : "justify-start")}>
                <div
                  className={clsx(
                    "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                    m.from === "you" ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-100",
                  )}
                >
                  {m.citations?.length
                    ? splitCitations(m.text, m.citations).map((s, j) =>
                        s.sources ? (
                          <mark key={j} className="rounded bg-brand-100 px-0.5 text-inherit dark:bg-brand-800/70" title="Cited from a live listing">
                            {s.text}
                          </mark>
                        ) : (
                          <Fragment key={j}>{s.text}</Fragment>
                        ),
                      )
                    : m.text}
                  {m.link && (
                    <Link to={m.link.to} onClick={() => setOpen(false)} className="mt-1 block font-semibold text-brand-700 underline dark:text-brand-300">
                      {m.link.label} →
                    </Link>
                  )}
                  {m.citations && citedSources(m.citations).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1" aria-label="Sources">
                      {citedSources(m.citations)
                        .map(sourceLink)
                        .filter((s): s is { to: string; label: string } => Boolean(s))
                        .map((s) => (
                          <Link
                            key={s.to}
                            to={s.to}
                            onClick={() => setOpen(false)}
                            className="chip border border-brand-300 bg-white text-brand-800 hover:bg-brand-50 dark:border-brand-700 dark:bg-stone-900 dark:text-brand-200"
                          >
                            {s.label}
                          </Link>
                        ))}
                    </div>
                  )}
                  {m.note && <p className="mt-1 text-xs italic text-stone-500">{m.note}</p>}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-stone-100 px-3 py-2 text-sm text-stone-500 dark:bg-stone-800">Thinking…</div>
              </div>
            )}
            <div ref={endRef} />
          </div>
          <div className="flex flex-wrap gap-1.5 px-4 pb-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="chip border border-stone-300 hover:border-brand-500 dark:border-stone-700" onClick={() => void ask(s)} disabled={busy}>
                {s}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="flex gap-2 border-t border-stone-200 p-3 dark:border-stone-800">
            <label className="flex-1">
              <span className="sr-only">Ask the helper</span>
              <input className="input" value={draft} maxLength={1000} onChange={(e) => setDraft(e.target.value)} placeholder="Ask a question…" />
            </label>
            <button type="submit" className="btn-primary px-3" aria-label="Send" disabled={busy}>
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
