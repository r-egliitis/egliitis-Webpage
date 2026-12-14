import "server-only";

import fs from "node:fs";
import path from "node:path";
import { contentFile, turnId, type McqRef, type Topic, type TurnRef } from "@/lib/exam/schema";

// Exam-prep content: every content/exam-prep/sbuek178-tier*.json, merged.
// Dropping in a new tier file adds its topics; no code change needed.
// Read synchronously at module scope: the files are static, so pages that use
// them prerender (see next/dist/docs caching guide, "synchronous I/O").

const DIR = path.join(process.cwd(), "content", "exam-prep");
const FILE = /^sbuek178-tier\d+\.json$/;

function load(): Topic[] {
  const files = fs
    .readdirSync(DIR)
    .filter((name) => FILE.test(name))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

  const topics: Topic[] = [];
  const seenTopics = new Set<string>();
  const seenMcqs = new Set<string>();
  for (const name of files) {
    const parsed = contentFile.safeParse(JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8")));
    if (!parsed.success) throw new Error(`content/exam-prep/${name}: ${parsed.error.issues[0]?.message}`);
    for (const topic of parsed.data.topics) {
      if (seenTopics.has(topic.id)) throw new Error(`Duplicate topic id "${topic.id}" in ${name}`);
      seenTopics.add(topic.id);
      for (const q of topic.mcq) {
        if (seenMcqs.has(q.id)) throw new Error(`Duplicate MCQ id "${q.id}" in ${name}`);
        seenMcqs.add(q.id);
      }
      topics.push(topic);
    }
  }
  // Stable sort: tier, then area (math before micro), then file order.
  return topics.sort((a, b) => a.tier - b.tier || (a.area === b.area ? 0 : a.area === "math" ? -1 : 1));
}

const TOPICS = load();

export function getTopics(): Topic[] {
  return TOPICS;
}

export function getTopic(id: string): Topic | undefined {
  return TOPICS.find((topic) => topic.id === id);
}

export function allMcqs(): McqRef[] {
  return TOPICS.flatMap((topic) => topic.mcq.map((q) => ({ ...q, topicId: topic.id })));
}

export function allTurns(): TurnRef[] {
  return TOPICS.flatMap((topic) =>
    topic.your_turn.map((item, i) => ({ ...item, itemId: turnId(topic.id, i), topicId: topic.id, topicTitle: topic.title })),
  );
}

export type ItemInfo = { topicId: string; topicTitle: Topic["title"]; q: Topic["title"]; label: string };

/** What an item_id refers to, for the attempt history. */
export function itemIndex(): Record<string, ItemInfo> {
  const index: Record<string, ItemInfo> = {};
  for (const topic of TOPICS) {
    topic.mcq.forEach((q) => {
      index[q.id] = { topicId: topic.id, topicTitle: topic.title, q: q.q, label: q.src };
    });
    topic.your_turn.forEach((item, i) => {
      index[turnId(topic.id, i)] = { topicId: topic.id, topicTitle: topic.title, q: item.q, label: `Your turn ${i + 1}` };
    });
  }
  return index;
}
