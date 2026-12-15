import type { Metadata } from "next"
import { QuestionImportView } from "@/components/teacher/question-import"

export const metadata: Metadata = { title: "প্রশ্ন ইমপোর্ট" }

export default function QuestionImportPage() {
  return <QuestionImportView />
}
