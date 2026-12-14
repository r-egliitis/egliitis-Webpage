import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TopicPage } from "@/components/exam/topic-page";
import { getTopic } from "@/lib/exam/content";

export default function ExamTopicPage({ params }: PageProps<"/os/exam/[topicId]">) {
  return (
    <Suspense fallback={null}>
      <TopicData params={params} />
    </Suspense>
  );
}

async function TopicData({ params }: Pick<PageProps<"/os/exam/[topicId]">, "params">) {
  const { topicId } = await params;
  const topic = getTopic(topicId);
  if (!topic) notFound();
  return <TopicPage key={topic.id} topic={topic} />;
}
