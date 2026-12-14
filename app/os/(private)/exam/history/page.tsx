import { Suspense } from "react";
import { AttemptHistory } from "@/components/exam/attempt-history";
import { ListSkeleton } from "@/components/os/skeletons";
import { itemIndex } from "@/lib/exam/content";
import { getAttempts } from "@/lib/exam/queries";

// Every answer you've given, newest first.
export default function ExamHistoryPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={6} />}>
      <HistoryData />
    </Suspense>
  );
}

async function HistoryData() {
  const attempts = await getAttempts();
  const index = itemIndex();
  // Only send the content for items that appear in the history.
  const items = Object.fromEntries(
    [...new Set(attempts.map((a) => a.itemId))].filter((id) => id in index).map((id) => [id, index[id]]),
  );
  return <AttemptHistory attempts={attempts} items={items} />;
}
