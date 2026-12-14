"use client";

import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { useExamProgress } from "@/components/exam/progress-provider";
import { pick } from "@/components/exam/ui";
import type { Mcq } from "@/lib/exam/schema";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D"];

/** One MCQ: four big options; a pick is recorded, then the answer and "why" show. */
export function McqCard({
  q,
  onAnswered,
  footer,
}: {
  q: Mcq;
  onAnswered?: (correct: boolean) => void;
  footer?: (picked: number) => React.ReactNode;
}) {
  const { language } = useLanguage();
  const { record } = useExamProgress();
  const [picked, setPicked] = useState<number | null>(null);

  function choose(index: number) {
    if (picked !== null) return;
    setPicked(index);
    const correct = index === q.a;
    record(q.id, "mcq", correct);
    onAnswered?.(correct);
  }

  return (
    <div>
      <p className="font-mono text-xs text-muted">{q.src}</p>
      <p className="mt-2 text-lg leading-relaxed">{pick(q.q, language)}</p>
      <ul className="mt-4 space-y-2">
        {q.opts.map((opt, index) => {
          const isAnswer = index === q.a;
          const isPicked = index === picked;
          const done = picked !== null;
          return (
            <li key={index}>
              <button
                type="button"
                onClick={() => choose(index)}
                disabled={done}
                className={cn(
                  "flex min-h-14 w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-base leading-snug transition-colors",
                  !done && "border-line hover:bg-fg/[0.04] active:bg-fg/[0.08]",
                  done && isAnswer && "border-emerald-500 bg-emerald-500/15",
                  done && isPicked && !isAnswer && "border-rose-500 bg-rose-500/15",
                  done && !isAnswer && !isPicked && "border-line opacity-60",
                )}
              >
                <span className="mt-px font-mono text-sm text-muted">{LETTERS[index]}</span>
                <span className="min-w-0 flex-1 break-words">{pick(opt, language)}</span>
                {done && isAnswer && <span aria-label="Correct answer">✓</span>}
                {done && isPicked && !isAnswer && <span aria-label="Your answer, wrong">✗</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {picked !== null && (
        <div aria-live="polite" className="mt-4">
          <p className={cn("text-base font-semibold", picked === q.a ? "text-emerald-500" : "text-rose-500")}>
            {picked === q.a ? "Correct" : `Incorrect, the answer is ${LETTERS[q.a]}`}
          </p>
          <p className="mt-1 text-base leading-relaxed text-muted">{q.why}</p>
          {footer?.(picked)}
        </div>
      )}
    </div>
  );
}
