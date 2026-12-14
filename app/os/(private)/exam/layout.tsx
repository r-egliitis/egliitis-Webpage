import { ExamProgressProvider } from "@/components/exam/progress-provider";
import { getLatest } from "@/lib/exam/queries";

// Exam prep (SBUEK_178). Content is static JSON and renders straight away;
// the latest result per item streams in and fills the score badges.
export default function ExamLayout({ children }: LayoutProps<"/os/exam">) {
  return <ExamProgressProvider initial={getLatest()}>{children}</ExamProgressProvider>;
}
