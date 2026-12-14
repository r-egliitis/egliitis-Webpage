import { ExamHome, type TopicRow } from "@/components/exam/exam-home";
import { getTopics } from "@/lib/exam/content";
import { topicItemIds } from "@/lib/exam/schema";

export default function ExamPage() {
  const rows: TopicRow[] = getTopics().map((topic) => ({
    id: topic.id,
    tier: topic.tier,
    area: topic.area,
    minutes: topic.minutes,
    title: topic.title,
    itemIds: topicItemIds(topic),
  }));
  return <ExamHome rows={rows} />;
}
