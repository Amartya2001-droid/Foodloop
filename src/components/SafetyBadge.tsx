import { ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import clsx from "clsx";
import type { SafetyLevel } from "@/domain/safety";

const STYLES: Record<SafetyLevel, { label: string; className: string; Icon: typeof ShieldCheck }> = {
  good: { label: "Looks good", className: "bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-100", Icon: ShieldCheck },
  caution: { label: "Check first", className: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-100", Icon: ShieldQuestion },
  unsafe: { label: "Don't use", className: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-100", Icon: ShieldAlert },
};

export default function SafetyBadge({ level, className }: { level: SafetyLevel; className?: string }) {
  const { label, className: tone, Icon } = STYLES[level];
  return (
    <span className={clsx("chip", tone, className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {label}
    </span>
  );
}
