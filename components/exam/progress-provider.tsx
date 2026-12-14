"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { recordAttempts, type AttemptInput } from "@/app/os/(private)/actions/exam";
import type { AttemptKind, Latest } from "@/lib/exam/schema";

// Exam progress on the client. The server's latest-per-item map streams in;
// every answer is applied locally at once, queued in localStorage and sent in
// the background. Failed sends stay queued and retry (on reconnect, when the
// tab comes back, and every 30 s). The UI never waits on the network.

const QUEUE_KEY = "exam:pending";

function readQueue(): AttemptInput[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as AttemptInput[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: AttemptInput[]) {
  try {
    if (queue.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    else localStorage.removeItem(QUEUE_KEY);
  } catch {
    // Storage blocked: the attempt is still sent once from memory below.
  }
}

function toLatest(queue: AttemptInput[]): Latest {
  const latest: Latest = {};
  for (const row of queue) {
    const prev = latest[row.itemId];
    if (!prev || Date.parse(prev.at) < Date.parse(row.at)) latest[row.itemId] = { correct: row.correct, at: row.at };
  }
  return latest;
}

type ProgressValue = {
  /** null until the server's results arrive. Local answers show either way. */
  latest: Latest | null;
  /** Answers not yet confirmed by the server (this device only). */
  queued: AttemptInput[];
  pending: number;
  record: (itemId: string, kind: AttemptKind, correct: boolean) => void;
};

const ProgressContext = createContext<ProgressValue | null>(null);

export function ExamProgressProvider({ initial, children }: { initial: Promise<Latest>; children: ReactNode }) {
  const [server, setServer] = useState<Latest | null>(null);
  const [local, setLocal] = useState<Latest>({});
  const [queued, setQueued] = useState<AttemptInput[]>([]);
  const memoryQueue = useRef<AttemptInput[]>([]);
  const flushing = useRef(false);
  const again = useRef(false);

  // Stored queue plus rows only in memory (when storage is blocked).
  const unsent = useCallback(() => {
    const stored = readQueue();
    const ids = new Set(stored.map((row) => row.id));
    return [...stored, ...memoryQueue.current.filter((row) => !ids.has(row.id))];
  }, []);

  useEffect(() => {
    let live = true;
    initial.then(
      (value) => live && setServer(value),
      () => live && setServer({}),
    );
    return () => {
      live = false;
    };
  }, [initial]);

  const flush = useCallback(async () => {
    // One send at a time; an answer given mid-send triggers another round.
    if (flushing.current) {
      again.current = true;
      return;
    }
    flushing.current = true;
    try {
      for (;;) {
        again.current = false;
        const batch = unsent().slice(0, 200);
        if (batch.length === 0) break;
        const result = await recordAttempts(batch);
        if (!result.ok) break;
        const sent = new Set(batch.map((row) => row.id));
        memoryQueue.current = memoryQueue.current.filter((row) => !sent.has(row.id));
        writeQueue(readQueue().filter((row) => !sent.has(row.id)));
        setQueued(unsent());
        if (!again.current && unsent().length === 0) break;
      }
    } catch {
      // Offline or the request failed; the queue keeps the rows for later.
    } finally {
      flushing.current = false;
    }
  }, [unsent]);

  useEffect(() => {
    // Answers queued on an earlier visit count right away.
    const queued = readQueue();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of browser storage
    setLocal((current) => ({ ...toLatest(queued), ...current }));
    setQueued(queued);
    flush();

    const retry = () => {
      if (document.visibilityState === "visible") flush();
    };
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    const timer = window.setInterval(retry, 30_000);
    return () => {
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
      window.clearInterval(timer);
    };
  }, [flush]);

  const record = useCallback(
    (itemId: string, kind: AttemptKind, correct: boolean) => {
      const row: AttemptInput = { id: crypto.randomUUID(), itemId, kind, correct, at: new Date().toISOString() };
      setLocal((current) => ({ ...current, [itemId]: { correct, at: row.at } }));
      memoryQueue.current.push(row);
      writeQueue([...readQueue(), row]);
      setQueued(unsent());
      flush();
    },
    [flush, unsent],
  );

  const latest = useMemo(() => {
    if (server === null && Object.keys(local).length === 0) return null;
    const merged: Latest = { ...(server ?? {}) };
    for (const [id, entry] of Object.entries(local)) {
      if (!merged[id] || Date.parse(merged[id].at) < Date.parse(entry.at)) merged[id] = entry;
    }
    return merged;
  }, [server, local]);

  const value = useMemo(() => ({ latest, queued, pending: queued.length, record }), [latest, queued, record]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useExamProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("useExamProgress must be used inside ExamProgressProvider");
  return context;
}

/** Correct / total over the given item ids, by their latest result. */
export function score(latest: Latest | null, itemIds: string[]) {
  let correct = 0;
  let answered = 0;
  for (const id of itemIds) {
    const entry = latest?.[id];
    if (!entry) continue;
    answered += 1;
    if (entry.correct) correct += 1;
  }
  return { correct, answered, total: itemIds.length };
}
