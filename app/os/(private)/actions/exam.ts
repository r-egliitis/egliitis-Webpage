"use server";

import { z } from "zod";
import { SAVE_FAILED, SESSION_EXPIRED, signedInClient } from "@/lib/os/server-action";
import { firstIssue, type ActionResult } from "@/lib/os/schemas";

// Exam-prep answers. Called from the client's offline queue, so it takes a
// batch and is idempotent: each attempt carries a client-made id, and a retry
// of rows that already landed is ignored. No revalidatePath: the client
// already shows the result, and pages read the latest rows on the next load.

const attempts = z
  .array(
    z.object({
      id: z.uuid(),
      itemId: z.string().min(1).max(200),
      kind: z.enum(["mcq", "turn"]),
      correct: z.boolean(),
      at: z.iso.datetime({ offset: true }),
    }),
  )
  .min(1)
  .max(200);

export type AttemptInput = z.input<typeof attempts>[number];

export async function recordAttempts(input: AttemptInput[]): Promise<ActionResult> {
  const parsed = attempts.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  const session = await signedInClient();
  if (!session) return SESSION_EXPIRED;

  const { error } = await session.supabase.from("exam_attempts").upsert(
    parsed.data.map((row) => ({
      id: row.id,
      item_id: row.itemId,
      kind: row.kind,
      correct: row.correct,
      created_at: row.at,
    })),
    { onConflict: "id", ignoreDuplicates: true },
  );
  return error ? SAVE_FAILED : { ok: true };
}
