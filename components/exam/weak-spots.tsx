"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { EmptyState } from "@/components/os/empty-state";
import { McqCard } from "@/components/exam/mcq-card";
import { useExamProgress } from "@/components/exam/progress-provider";
import { ExamBar, pick } from "@/components/exam/ui";
import type { McqRef, TurnRef } from "@/lib/exam/schema";

type Miss = { kind: "mcq"; at: string; q: McqRef } | { kind: "turn"; at: string; item: TurnRef };

/**
 * Every MCQ whose latest attempt was wrong, plus "your turn" items marked
 * "I didn't", newest miss first. Items answered on this page stay listed
 * (with their new result) until you leave, so the list doesn't jump.
 */
export function WeakSpots({ mcqs, turns }: { mcqs: McqRef[]; turns: TurnRef[] }) {
  const { language } = useLanguage();
  const { latest } = useExamProgress();
  const [kept, setKept] = useState<Record<string, string>>({}); // item id -> miss time when first shown

  const misses: Miss[] = [];
  for (const q of mcqs) {
    const entry = latest?.[q.id];
    const at = kept[q.id] ?? (entry && !entry.correct ? entry.at : undefined);
    if (at) misses.push({ kind: "mcq", at, q });
  }
  for (const item of turns) {
    const entry = latest?.[item.itemId];
    const at = kept[item.itemId] ?? (entry && !entry.correct ? entry.at : undefined);
    if (at) misses.push({ kind: "turn", at, item });
  }
  misses.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  // Remember the original miss time, so answering doesn't reorder the list.
  const keep = (id: string, at: string) => setKept((current) => (id in current ? current : { ...current, [id]: at }));

  return (
    <div className="mx-auto max-w-2xl">
      <ExamBar current="/os/exam/weak" />
      <h1 className="mt-6 text-3xl font-bold tracking-tight">Weak spots</h1>
      <p className="mt-1 text-base text-muted">Everything you last got wrong, newest first.</p>

      <div className="mt-6">
        {latest === null ? null : misses.length === 0 ? (
          <EmptyState title="No misses">Wrong answers from quizzes and “I didn’t” problems show up here.</EmptyState>
        ) : (
          <ul className="space-y-4">
            {misses.map((miss) =>
              miss.kind === "mcq" ? (
                <li key={miss.q.id} className="rounded-2xl border border-line px-4 py-4">
                  <McqCard q={miss.q} onAnswered={() => keep(miss.q.id, kept[miss.q.id] ?? miss.at)} />
                  <Link
                    href={`/os/exam/${miss.q.topicId}`}
                    className="mt-3 inline-flex h-11 items-center font-mono text-xs text-muted hover:text-fg"
                  >
                    Open topic →
                  </Link>
                </li>
              ) : (
                <li key={miss.item.itemId} className="rounded-2xl border border-line px-4 py-4">
                  <p className="font-mono text-xs text-muted">Your turn · {pick(miss.item.topicTitle, language)}</p>
                  <p className="mt-2 text-base leading-relaxed">{pick(miss.item.q, language)}</p>
                  <Link
                    href={`/os/exam/${miss.item.topicId}?tab=turn`}
                    className="mt-3 inline-flex h-11 items-center rounded-full border border-line px-4 text-base hover:bg-fg/[0.05]"
                  >
                    Try it again →
                  </Link>
                </li>
              ),
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
