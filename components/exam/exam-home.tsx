"use client";

import Link from "next/link";
import { ProgressBar } from "@/components/os/progress-bar";
import { score, useExamProgress } from "@/components/exam/progress-provider";
import { DaysToExam, ExamBar, ScoreBadge } from "@/components/exam/ui";
import type { Area, Bi } from "@/lib/exam/schema";

export type TopicRow = { id: string; tier: number; area: Area; minutes: number; title: Bi; itemIds: string[] };

const AREAS: { area: Area; label: string }[] = [
  { area: "math", label: "Mathematics" },
  { area: "micro", label: "Microeconomics" },
];

export function ExamHome({ rows }: { rows: TopicRow[] }) {
  const { latest } = useExamProgress();
  const overall = score(latest, rows.flatMap((row) => row.itemIds));
  const tiers = [...new Set(rows.map((row) => row.tier))].sort();

  return (
    <div className="mx-auto max-w-2xl">
      <ExamBar current="/os/exam" />

      <p className="mt-6 font-mono text-xs text-muted">SBUEK_178 · Fri 18.12.2026</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        <DaysToExam /> <span className="text-muted">to the exam</span>
      </h1>

      <div className="mt-6">
        <div className="mb-2 flex items-baseline justify-between text-base">
          <span>Overall</span>
          <span className="font-mono text-sm tabular-nums text-muted">
            {overall.correct}/{overall.total}
          </span>
        </div>
        <ProgressBar done={overall.correct} total={overall.total} label="Overall exam progress" />
        <Link
          href="/os/exam/history"
          className="mt-3 inline-flex h-11 items-center rounded-full border border-line px-4 text-base transition-colors hover:bg-fg/[0.05]"
        >
          Answer history →
        </Link>
      </div>

      {tiers.map((tier) => (
        <section key={tier} className="mt-10">
          <h2 className="font-mono text-xs uppercase tracking-widest text-muted">Tier {tier}</h2>
          {AREAS.map(({ area, label }) => {
            const topics = rows.filter((row) => row.tier === tier && row.area === area);
            if (topics.length === 0) return null;
            return (
              <div key={area} className="mt-4">
                <h3 className="text-lg font-semibold">{label}</h3>
                <ul className="mt-2 divide-y divide-line border-y border-line">
                  {topics.map((topic) => (
                    <li key={topic.id}>
                      <Link
                        href={`/os/exam/${topic.id}`}
                        className="flex min-h-14 items-center gap-3 py-3 transition-colors hover:bg-fg/[0.03]"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-base leading-snug">{topic.title.en}</span>
                          <span className="mt-0.5 block text-sm italic leading-snug text-muted">{topic.title.lv}</span>
                        </span>
                        <span className="shrink-0 font-mono text-xs text-muted">~{topic.minutes}m</span>
                        <ScoreBadge itemIds={topic.itemIds} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
