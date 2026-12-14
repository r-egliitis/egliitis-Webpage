import { Drill } from "@/components/exam/drill";
import { allMcqs } from "@/lib/exam/content";

export default function ExamDrillPage() {
  return <Drill all={allMcqs()} />;
}
