"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useLanguage, type Language } from "@/components/language-provider";
import { score, useExamProgress } from "@/components/exam/progress-provider";
import type { Bi } from "@/lib/exam/schema";
import { todayInRiga } from "@/lib/os/dates";
import { cn } from "@/lib/utils";

export const pick = (text: Bi, language: Language) => text[language] || text.en;

/** The shared EN/LV choice (same setting as the public site). */
export function LangToggle({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useLanguage();
  if (compact) {
    // One 44px button showing the current language; tap to switch.
    const next = language === "en" ? "lv" : "en";
    return (
      <button
        type="button"
        onClick={() => setLanguage(next)}
        aria-label={`Question language: ${language === "en" ? "English" : "Latvian"}. Switch to ${next === "en" ? "English" : "Latvian"}`}
        className="h-11 min-w-11 rounded-full border border-line px-2 font-mono text-sm uppercase transition-colors hover:bg-fg/[0.05]"
      >
        {language}
      </button>
    );
  }
  return (
    <div role="group" aria-label="Question language" className="flex rounded-full border border-line">
      {(["en", "lv"] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          aria-pressed={language === lang}
          onClick={() => setLanguage(lang)}
          className={cn(
            "h-11 min-w-11 rounded-full px-3 font-mono text-sm uppercase transition-colors",
            language === lang ? "bg-fg text-surface" : "text-muted hover:text-fg",
          )}
        >
          {lang}
        </button>
      ))}
    </div>
  );
}

const links = [
  { href: "/os/exam", label: "Topics" },
  { href: "/os/exam/drill", label: "Drill" },
  { href: "/os/exam/weak", label: "Weak spots" },
] as const;

/** Top bar of every exam page: section links and the language toggle. */
export function ExamBar({ current }: { current?: (typeof links)[number]["href"] }) {
  const { pending } = useExamProgress();
  return (
    <div className="flex items-center justify-between gap-2">
      <nav aria-label="Exam prep" className="-ml-2 flex min-w-0 overflow-x-auto [scrollbar-width:none]">
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={current === href ? "page" : undefined}
            className={cn(
              "flex h-11 shrink-0 items-center rounded-full px-2.5 text-[0.9375rem] transition-colors",
              current === href ? "bg-fg/[0.07] font-medium text-fg" : "text-muted hover:text-fg",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-2">
        {pending > 0 && (
          <span title="Answers waiting to sync" className="font-mono text-xs text-muted">
            ↻{pending}
          </span>
        )}
        <LangToggle compact />
      </div>
    </div>
  );
}

/** "x/y": items whose latest result is correct / all items. */
export function ScoreBadge({ itemIds, className }: { itemIds: string[]; className?: string }) {
  const { latest } = useExamProgress();
  const { correct, total } = score(latest, itemIds);
  const full = total > 0 && correct === total;
  return (
    <span
      aria-label={`${correct} of ${total} correct`}
      className={cn(
        "inline-flex h-7 shrink-0 items-center rounded-full border px-2.5 font-mono text-sm tabular-nums",
        full ? "border-emerald-500/50 bg-emerald-500/15 text-fg" : "border-line text-muted",
        className,
      )}
    >
      {latest ? correct : "–"}/{total}
    </span>
  );
}

// Re-read the date every minute; on the server there is no "today".
function subscribeMinute(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
}

const EXAM_DAY = "2026-12-18";

/** Whole days from today (Riga) to the exam day; 0 on the day. */
export function DaysToExam() {
  const today = useSyncExternalStore(subscribeMinute, () => todayInRiga(), () => null);
  if (today === null) return <span className="invisible">0 days</span>;
  const days = Math.round((Date.parse(EXAM_DAY) - Date.parse(today)) / 86_400_000);
  if (days > 1) return <span>{days} days</span>;
  if (days === 1) return <span>Tomorrow</span>;
  if (days === 0) return <span>Today</span>;
  return <span>Done</span>;
}
