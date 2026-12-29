import { MessageCircle, Send, X } from "lucide-react";
import clsx from "clsx";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useStore } from "@/data/store";
import { answer, SUGGESTIONS, type AssistantReply } from "@/domain/assistant";

type Message = { from: "you" | "helper"; reply: AssistantReply };

export default function AssistantChat() {
  const { listings, organizations } = useStore();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { from: "helper", reply: { text: "Hi, I'm the FoodLoop helper. Ask me about finding or posting food, pickups or food safety." } },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  // Braces matter: newer browsers return a Promise from scrollIntoView, and
  // React would try to call it as the effect's cleanup.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, open]);

  const ask = (text: string) => {
    if (!text.trim()) return;
    setMessages((m) => [...m, { from: "you", reply: { text } }, { from: "helper", reply: answer(text, { listings, organizations }) }]);
    setDraft("");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(draft);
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
          className="card fixed bottom-24 right-5 z-50 flex h-[min(520px,70vh)] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden"
        >
          <header className="border-b border-stone-200 bg-brand-600 px-4 py-3 text-white dark:border-stone-800">
            <h2 className="font-semibold">FoodLoop helper</h2>
            <p className="text-xs text-brand-100">Answers from FoodLoop&apos;s own data and food-safety basics.</p>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={clsx("flex", m.from === "you" ? "justify-end" : "justify-start")}>
                <div
                  className={clsx(
                    "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                    m.from === "you" ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-100",
                  )}
                >
                  {m.reply.text}
                  {m.reply.link && (
                    <Link to={m.reply.link.to} onClick={() => setOpen(false)} className="mt-1 block font-semibold text-brand-700 underline dark:text-brand-300">
                      {m.reply.link.label} →
                    </Link>
                  )}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="flex flex-wrap gap-1.5 px-4 pb-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="chip border border-stone-300 hover:border-brand-500 dark:border-stone-700" onClick={() => ask(s)}>
                {s}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="flex gap-2 border-t border-stone-200 p-3 dark:border-stone-800">
            <label className="flex-1">
              <span className="sr-only">Ask the helper</span>
              <input className="input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask a question…" />
            </label>
            <button type="submit" className="btn-primary px-3" aria-label="Send">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
