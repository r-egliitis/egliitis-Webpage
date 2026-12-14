"use client";

import { useState } from "react";
import { McqCard } from "@/components/exam/mcq-card";
import type { Mcq } from "@/lib/exam/schema";

export const primaryButton =
  "inline-flex h-12 items-center justify-center rounded-full bg-fg px-6 text-base font-medium text-surface transition-opacity hover:opacity-90";
export const secondaryButton =
  "inline-flex h-12 items-center justify-center rounded-full border border-line px-6 text-base transition-colors hover:bg-fg/[0.05]";

/** One question at a time, then a score screen with Retry. */
export function Quiz({ questions, onRetry }: { questions: Mcq[]; onRetry?: () => void }) {
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const [round, setRound] = useState(0);

  if (questions.length === 0) return <p className="text-base text-muted">No questions here yet.</p>;

  if (index >= questions.length) {
    return (
      <div className="py-6 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-muted">Score</p>
        <p className="mt-2 text-5xl font-bold tabular-nums">
          {right}/{questions.length}
        </p>
        <button
          type="button"
          className={`${primaryButton} mt-8`}
          onClick={() => {
            setIndex(0);
            setRight(0);
            setRound((r) => r + 1);
            onRetry?.();
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  const q = questions[index];
  const last = index === questions.length - 1;
  return (
    <div>
      <p className="mb-3 font-mono text-xs text-muted">
        Question {index + 1} of {questions.length}
      </p>
      <McqCard
        key={`${round}:${q.id}`}
        q={q}
        onAnswered={(correct) => correct && setRight((r) => r + 1)}
        footer={() => (
          <button type="button" className={`${primaryButton} mt-5 w-full`} onClick={() => setIndex(index + 1)}>
            {last ? "See score" : "Next"}
          </button>
        )}
      />
    </div>
  );
}
