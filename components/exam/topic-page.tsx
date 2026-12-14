"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useLanguage } from "@/components/language-provider";
import { Quiz } from "@/components/exam/quiz";
import { FlashcardsView, LearnView, TurnView, WorkedView } from "@/components/exam/topic-views";
import { LangToggle, ScoreBadge, pick } from "@/components/exam/ui";
import { topicItemIds, type Topic } from "@/lib/exam/schema";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "learn", label: "Learn" },
  { id: "worked", label: "Worked example" },
  { id: "turn", label: "Your turn" },
  { id: "quiz", label: "Quiz" },
  { id: "cards", label: "Flashcards" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export function TopicPage({ topic }: { topic: Topic }) {
  const { language } = useLanguage();
  const params = useSearchParams();
  const requested = params.get("tab");
  const tab: TabId = TABS.some((t) => t.id === requested) ? (requested as TabId) : "learn";
  const activeRef = useRef<HTMLButtonElement>(null);

  // Keep the active tab visible in the sideways-scrolling row.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab]);

  function select(id: TabId) {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", id);
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-2">
        <Link href="/os/exam" className="flex h-11 items-center font-mono text-xs text-muted hover:text-fg">
          ← Topics
        </Link>
        <LangToggle />
      </div>

      <div className="mt-3 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{pick(topic.title, language)}</h1>
          <p className="mt-1 text-base italic text-muted">
            {language === "lv" ? topic.title.en : topic.title.lv} · ~{topic.minutes} min
          </p>
        </div>
        <ScoreBadge itemIds={topicItemIds(topic)} className="mt-1" />
      </div>

      <div
        role="tablist"
        aria-label="Topic sections"
        className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 -mx-5 mt-5 flex gap-1 overflow-x-auto border-b border-line bg-surface/90 px-5 backdrop-blur-md [scrollbar-width:none] sm:-mx-8 sm:px-8 md:top-0 md:mx-0 md:px-0"
      >
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            ref={id === tab ? activeRef : undefined}
            type="button"
            role="tab"
            aria-selected={id === tab}
            onClick={() => select(id)}
            className={cn(
              "relative h-12 shrink-0 px-3 text-base transition-colors",
              id === tab ? "font-medium text-fg" : "text-muted hover:text-fg",
            )}
          >
            {label}
            <span
              aria-hidden
              className={cn("absolute inset-x-3 bottom-0 h-0.5 rounded-full", id === tab ? "bg-accent" : "bg-transparent")}
            />
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-6">
        {tab === "learn" && <LearnView topic={topic} />}
        {tab === "worked" && <WorkedView topic={topic} />}
        {tab === "turn" && <TurnView topic={topic} />}
        {tab === "quiz" && <Quiz questions={topic.mcq} />}
        {tab === "cards" && <FlashcardsView topic={topic} />}
      </div>
    </div>
  );
}
