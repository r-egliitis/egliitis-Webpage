import "server-only";

import { cache } from "react";
import { createClient, getUser } from "@/lib/supabase/server";
import type { Latest } from "@/lib/exam/schema";

const COURSE = "SBUEK_178";

/** The newest attempt per item_id for the signed-in user (RLS scopes the rows). */
export const getLatest = cache(async (): Promise<Latest> => {
  const user = await getUser(); // verifies the session; opts out of prerendering
  if (!user) return {};
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("exam_attempts")
    .select("item_id, correct, created_at")
    .eq("course", COURSE)
    .order("created_at", { ascending: false })
    .limit(10000);
  if (error) throw error;

  const latest: Latest = {};
  for (const row of data) {
    if (!(row.item_id in latest)) latest[row.item_id] = { correct: row.correct, at: row.created_at };
  }
  return latest;
});
