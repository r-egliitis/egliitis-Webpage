import "server-only";

import { cache } from "react";
import { createClient, getUser } from "@/lib/supabase/server";
import type { Latest } from "@/lib/exam/schema";

const COURSE = "SBUEK_178";
const PAGE = 1000; // PostgREST's default max rows per request

export type AttemptRow = { id: string; itemId: string; kind: "mcq" | "turn"; correct: boolean; at: string };

/** Every attempt of the signed-in user, newest first (RLS scopes the rows). */
export const getAttempts = cache(async (): Promise<AttemptRow[]> => {
  const user = await getUser(); // verifies the session; opts out of prerendering
  if (!user) return [];
  const supabase = await createClient();

  const rows: AttemptRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("exam_attempts")
      .select("id, item_id, kind, correct, created_at")
      .eq("course", COURSE)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    for (const row of data) {
      rows.push({ id: row.id, itemId: row.item_id, kind: row.kind, correct: row.correct, at: row.created_at });
    }
    if (data.length < PAGE) return rows;
  }
});

/** The newest attempt per item_id. */
export const getLatest = cache(async (): Promise<Latest> => {
  const latest: Latest = {};
  for (const row of await getAttempts()) {
    if (!(row.itemId in latest)) latest[row.itemId] = { correct: row.correct, at: row.at };
  }
  return latest;
});
