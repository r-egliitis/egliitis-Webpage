"use client";

import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { useExamProgress } from "@/components/exam/progress-provider";
import { primaryButton, secondaryButton } from "@/components/exam/quiz";
import { pick } from "@/components/exam/ui";
import { turnId, type Topic } from "@/lib/exam/schema";
import { cn } from "@/lib/utils";

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-8 font-mono text-xs uppercase tracking-widest text-muted">{children}</h2>;
}

export function LearnView({ topic }: { topic: Topic }) {
  return (
    <div>
      <div className="rounded-2xl border border-line bg-fg/[0.04] px-4 py-4">
        <p className="font-mono text-xs uppercase tracking-widest text-muted">Why it matters</p>
        <p className="mt-2 text-base leading-relaxed">{topic.exam}</p>
      </div>

      <div className="mt-6 space-y-4">
        {topic.explain.map((paragraph, i) => (
          <p key={i} className="text-base leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>

      {topic.formulas.length > 0 && (
        <>
          <Heading>Formulas</Heading>
          <ul className="mt-3 space-y-2">
            {topic.formulas.map((formula, i) => (
              <li
                key={i}
                className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-line px-4 py-3 font-mono text-lg leading-relaxed"
              >
                {formula}
              </li>
            ))}
          </ul>
        </>
      )}

      {topic.traps.length > 0 && (
        <>
          <Heading>Traps</Heading>
          <ul className="mt-3 space-y-3">
            {topic.traps.map((trap, i) => (
              <li key={i} className="flex gap-3 text-base leading-relaxed">
                <span aria-hidden className="text-rose-500">
                  !
                </span>
                <span className="min-w-0 flex-1">{trap}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {topic.terms.length > 0 && (
        <>
          <Heading>Terms</Heading>
          <table className="mt-3 w-full table-fixed border-collapse text-base">
            <thead>
              <tr className="text-left font-mono text-xs text-muted">
                <th className="pb-2 font-normal">EN</th>
                <th className="pb-2 font-normal">LV</th>
              </tr>
            </thead>
            <tbody>
              {topic.terms.map(([en, lv], i) => (
                <tr key={i} className="border-t border-line align-top">
                  <td className="break-words py-2 pr-3">{en}</td>
                  <td className="break-words py-2 italic text-muted">{lv}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

export function WorkedView({ topic }: { topic: Topic }) {
  const { language } = useLanguage();
  const { steps, q, ans } = topic.worked;
  const [shown, setShown] = useState(0);
  const all = shown >= steps.length;

  return (
    <div>
      <p className="text-lg leading-relaxed">{pick(q, language)}</p>
      <ol className="mt-5 space-y-4">
        {steps.slice(0, shown).map((step, i) => (
          <li key={i} className="flex gap-3">
            <span className="mt-0.5 font-mono text-sm text-muted">{i + 1}.</span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold leading-relaxed">{step.do}</p>
              {step.why && <p className="mt-1 text-base leading-relaxed text-muted">{step.why}</p>}
            </div>
          </li>
        ))}
      </ol>
      {all ? (
        <div className="mt-6 rounded-2xl border border-emerald-500/50 bg-emerald-500/10 px-4 py-3">
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Answer</p>
          <p className="mt-1 text-base font-semibold leading-relaxed">{ans}</p>
          <button type="button" className={`${secondaryButton} mt-4`} onClick={() => setShown(0)}>
            Start over
          </button>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className={primaryButton} onClick={() => setShown(shown + 1)}>
            Show step {shown + 1} of {steps.length}
          </button>
          <button type="button" className={secondaryButton} onClick={() => setShown(steps.length)}>
            Show all
          </button>
        </div>
      )}
    </div>
  );
}

function TurnItem({ topicId, index, item }: { topicId: string; index: number; item: Topic["your_turn"][number] }) {
  const { language } = useLanguage();
  const { latest, record } = useExamProgress();
  const [revealed, setRevealed] = useState(false);
  const id = turnId(topicId, index);
  const result = latest?.[id];

  return (
    <li className="rounded-2xl border border-line px-4 py-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 font-mono text-sm text-muted">{index + 1}.</span>
        <p className="min-w-0 flex-1 text-base leading-relaxed">{pick(item.q, language)}</p>
        {result && (
          <span
            className={cn("shrink-0 text-sm", result.correct ? "text-emerald-500" : "text-rose-500")}
            aria-label={result.correct ? "Last time: got it" : "Last time: didn't get it"}
          >
            {result.correct ? "✓" : "✗"}
          </span>
        )}
      </div>
      {revealed ? (
        <div className="mt-4">
          <ol className="space-y-2 border-l border-line pl-4">
            {item.steps.map((step, i) => (
              <li key={i} className="text-base leading-relaxed text-muted">
                {step}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-base font-semibold leading-relaxed">{item.ans}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => record(id, "turn", true)}
              className={cn(
                secondaryButton,
                "px-3",
                result?.correct === true && "border-emerald-500 bg-emerald-500/15",
              )}
            >
              I got it
            </button>
            <button
              type="button"
              onClick={() => record(id, "turn", false)}
              className={cn(secondaryButton, "px-3", result?.correct === false && "border-rose-500 bg-rose-500/15")}
            >
              I didn&apos;t
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={`${secondaryButton} mt-4 w-full`} onClick={() => setRevealed(true)}>
          Reveal solution
        </button>
      )}
    </li>
  );
}

export function TurnView({ topic }: { topic: Topic }) {
  if (topic.your_turn.length === 0) return <p className="text-base text-muted">No problems here yet.</p>;
  return (
    <ul className="space-y-4">
      {topic.your_turn.map((item, i) => (
        <TurnItem key={i} topicId={topic.id} index={i} item={item} />
      ))}
    </ul>
  );
}

export function FlashcardsView({ topic }: { topic: Topic }) {
  const { cards } = topic;
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  if (cards.length === 0) return <p className="text-base text-muted">No cards here yet.</p>;
  const card = cards[index];
  const go = (to: number) => {
    setIndex((to + cards.length) % cards.length);
    setFlipped(false);
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setFlipped(!flipped)}
        aria-label={flipped ? "Show front" : "Show back"}
        className={cn(
          "flex min-h-56 w-full flex-col items-center justify-center rounded-2xl border px-5 py-8 text-center transition-colors",
          flipped ? "border-fg/40 bg-fg/[0.06]" : "border-line hover:bg-fg/[0.03]",
        )}
      >
        <span className="font-mono text-xs uppercase tracking-widest text-muted">{flipped ? "Back" : "Front"}</span>
        <span className={cn("mt-3 break-words leading-relaxed", flipped ? "text-lg" : "text-2xl font-semibold")}>
          {flipped ? card.b : card.f}
        </span>
        {!flipped && <span className="mt-4 text-sm text-muted">Tap to flip</span>}
      </button>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button type="button" className={secondaryButton} onClick={() => go(index - 1)}>
          Prev
        </button>
        <span className="font-mono text-sm tabular-nums text-muted">
          {index + 1}/{cards.length}
        </span>
        <button type="button" className={secondaryButton} onClick={() => go(index + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
