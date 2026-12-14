"use client";

import { useEffect, useState } from "react";
import { Quiz } from "@/components/exam/quiz";
import { ExamBar } from "@/components/exam/ui";
import type { McqRef } from "@/lib/exam/schema";

const SIZE = 15;

function sample(all: McqRef[]): McqRef[] {
  const copy = [...all];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, SIZE);
}

/** 15 random MCQs from every loaded topic. Shuffled after mount (random ≠ prerenderable). */
export function Drill({ all }: { all: McqRef[] }) {
  const [round, setRound] = useState<{ n: number; questions: McqRef[] } | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the shuffle must happen on the client only
    setRound({ n: 0, questions: sample(all) });
  }, [all]);

  return (
    <div className="mx-auto max-w-2xl">
      <ExamBar current="/os/exam/drill" />
      <h1 className="mt-6 text-3xl font-bold tracking-tight">Drill</h1>
      <p className="mt-1 text-base text-muted">
        {Math.min(SIZE, all.length)} random questions from all {all.length}.
      </p>
      <div className="mt-6">
        {round && (
          <Quiz
            key={round.n}
            questions={round.questions}
            onRetry={() => setRound({ n: round.n + 1, questions: sample(all) })}
          />
        )}
      </div>
    </div>
  );
}
