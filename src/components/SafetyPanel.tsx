import { CheckCircle2, CircleAlert, OctagonX } from "lucide-react";
import type { SafetyAssessment, SafetyLevel } from "@/domain/safety";
import SafetyBadge from "./SafetyBadge";

const ICON: Record<SafetyLevel, JSX.Element> = {
  good: <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />,
  caution: <CircleAlert className="h-4 w-4 shrink-0 text-amber-500" aria-hidden />,
  unsafe: <OctagonX className="h-4 w-4 shrink-0 text-red-600" aria-hidden />,
};

export default function SafetyPanel({ assessment }: { assessment: SafetyAssessment }) {
  return (
    <section className="card p-5" aria-labelledby="safety-heading">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="safety-heading" className="font-semibold">
          Safety check
        </h2>
        <SafetyBadge level={assessment.level} />
      </div>
      <ul className="space-y-2 text-sm">
        {assessment.checks.map((c) => (
          <li key={c.id} className="flex gap-2">
            {ICON[c.level]}
            <span>{c.message}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-stone-500">
        Based on best-before dates, storage and recorded temperatures. It isn't a food-safety certification, so use your own
        judgement too.
      </p>
    </section>
  );
}
