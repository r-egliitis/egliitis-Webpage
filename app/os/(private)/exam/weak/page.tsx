import { WeakSpots } from "@/components/exam/weak-spots";
import { allMcqs, allTurns } from "@/lib/exam/content";

export default function ExamWeakPage() {
  return <WeakSpots mcqs={allMcqs()} turns={allTurns()} />;
}
