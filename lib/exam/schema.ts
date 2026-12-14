import { z } from "zod";

// Shape of content/exam-prep/sbuek178-tier*.json (schema: 1). Content is plain
// text with Unicode math; it is always rendered as text, never as HTML.

const bi = z.object({ en: z.string(), lv: z.string() });

const mcq = z.object({
  id: z.string().min(1),
  src: z.string(),
  q: bi,
  opts: z.array(bi).length(4),
  a: z.number().int().min(0).max(3),
  why: z.string(),
});

const topic = z.object({
  id: z.string().min(1),
  tier: z.number().int().min(1).max(3),
  area: z.enum(["math", "micro"]),
  minutes: z.number(),
  title: bi,
  exam: z.string(),
  explain: z.array(z.string()),
  formulas: z.array(z.string()),
  terms: z.array(z.tuple([z.string(), z.string()])),
  traps: z.array(z.string()),
  worked: z.object({
    q: bi,
    steps: z.array(z.object({ do: z.string(), why: z.string() })),
    ans: z.string(),
  }),
  your_turn: z.array(z.object({ q: bi, steps: z.array(z.string()), ans: z.string() })),
  mcq: z.array(mcq),
  cards: z.array(z.object({ f: z.string(), b: z.string() })),
});

export const contentFile = z.object({
  schema: z.literal(1),
  topics: z.array(topic),
});

export type Bi = z.infer<typeof bi>;
export type Mcq = z.infer<typeof mcq>;
export type Topic = z.infer<typeof topic>;
export type Area = Topic["area"];

export type AttemptKind = "mcq" | "turn";

/** Latest result per item_id (MCQ id, or `${topicId}:turn:${index}`). */
export type Latest = Record<string, { correct: boolean; at: string }>;

/** An MCQ plus the topic it belongs to, for drill and weak-spots lists. */
export type McqRef = Mcq & { topicId: string };

/** A "your turn" problem with its stable item id. */
export type TurnRef = Topic["your_turn"][number] & { itemId: string; topicId: string; topicTitle: Bi };

export const turnId = (topicId: string, index: number) => `${topicId}:turn:${index}`;

/** Every item that counts toward a topic's score. */
export function topicItemIds(topic: Topic): string[] {
  return [...topic.mcq.map((q) => q.id), ...topic.your_turn.map((_, i) => turnId(topic.id, i))];
}
