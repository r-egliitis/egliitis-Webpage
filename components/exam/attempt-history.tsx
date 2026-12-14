"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { EmptyState } from "@/components/os/empty-state";
import { useExamProgress } from "@/components/exam/progress-provider";
import { ExamBar, pick } from "@/components/exam/ui";
import type { ItemInfo } from "@/lib/exam/content";
import type { AttemptRow } from "@/lib/exam/queries";
import { TIME_ZONE, todayInRiga } from "@/lib/os/dates";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "wrong", label: "Wrong" },
  { id: "mcq", label: "Quiz" },
  { id: "turn", label: "Your turn" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

const timeFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
});

type Row = AttemptRow & { waiting?: boolean };

/** Every answer you've given, newest first, grouped by day (Riga time). */
export function AttemptHistory({ attempts, items }: { attempts: AttemptRow[]; items: Record<string, ItemInfo> }) {
  const { language } = useLanguage();
  const { queued } = useExamProgress();
  const [filter, setFilter] = useState<Filter>("all");

  // Answers still waiting to sync from this device come first.
  const known = new Set(attempts.map((a) => a.id));
  const rows: Row[] = [
    ...queued
      .filter((q) => !known.has(q.id))
      .map((q) => ({ id: q.id, itemId: q.itemId, kind: q.kind, correct: q.correct, at: q.at, waiting: true })),
    ...attempts,
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  const total = rows.length;
  const right = rows.filter((r) => r.correct).length;
  const today = todayInRiga();
  const todayCount = rows.filter((r) => todayInRiga(new Date(r.at)) === today).length;

  const shown = rows.filter(
    (r) => filter === "all" || (filter === "wrong" ? !r.correct : r.kind === filter),
  );
  const days: { day: string; rows: Row[] }[] = [];
  for (const row of shown) {
    const day = todayInRiga(new Date(row.at));
    if (days.at(-1)?.day !== day) days.push({ day, rows: [] });
    days.at(-1)!.rows.push(row);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <ExamBar />
      <h1 className="mt-6 text-3xl font-bold tracking-tight">History</h1>
      <p className="mt-1 text-base text-muted">Every answer you&apos;ve given, newest first.</p>

      <dl className="mt-6 grid grid-cols-3 gap-2 text-center">
        {[
          { label: "Answers", value: total },
          { label: "Correct", value: total ? `${Math.round((right / total) * 100)}%` : "–" },
          { label: "Today", value: todayCount },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-2xl border border-line px-2 py-3">
            <dt className="font-mono text-xs text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div role="group" aria-label="Filter answers" className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={cn(
              "h-11 rounded-full border px-4 text-base transition-colors",
              filter === id ? "border-fg bg-fg text-surface" : "border-line text-muted hover:text-fg",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {days.length === 0 ? (
          <EmptyState title={total === 0 ? "No answers yet" : "Nothing matches"}>
            {total === 0 ? "Answer a quiz question or a “your turn” problem and it shows up here." : "Try another filter."}
          </EmptyState>
        ) : (
          days.map(({ day, rows: dayRows }) => (
            <section key={day} className="mb-6">
              <h2 className="flex items-baseline justify-between font-mono text-xs uppercase tracking-widest text-muted">
                <span>{day === today ? "Today" : dayFormat.format(new Date(`${day}T12:00:00Z`))}</span>
                <span className="normal-case tracking-normal">
                  {dayRows.filter((r) => r.correct).length}/{dayRows.length} correct
                </span>
              </h2>
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {dayRows.map((row) => {
                  const info = items[row.itemId];
                  return (
                    <li key={row.id}>
                      <Link
                        href={info ? `/os/exam/${info.topicId}?tab=${row.kind === "mcq" ? "quiz" : "turn"}` : "/os/exam"}
                        className="flex min-h-14 items-start gap-3 py-3 transition-colors hover:bg-fg/[0.03]"
                      >
                        <span
                          aria-label={row.correct ? "Correct" : "Wrong"}
                          className={cn(
                            "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-sm",
                            row.correct ? "bg-emerald-500/20 text-emerald-500" : "bg-rose-500/20 text-rose-500",
                          )}
                        >
                          {row.correct ? "✓" : "✗"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 block text-base leading-snug">
                            {info ? pick(info.q, language) : row.itemId}
                          </span>
                          <span className="mt-0.5 block text-sm text-muted">
                            {info ? `${pick(info.topicTitle, language)} · ${info.label}` : "Removed question"}
                          </span>
                        </span>
                        <span className="shrink-0 text-right font-mono text-xs text-muted">
                          {timeFormat.format(new Date(row.at))}
                          {row.waiting && <span className="mt-0.5 block">↻ not synced</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
