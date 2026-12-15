import type { Metadata } from "next"
import { NewQuestionView } from "@/components/teacher/question-form"

export const metadata: Metadata = { title: "নতুন প্রশ্ন" }

export default function NewQuestionPage() {
  return <NewQuestionView />
}
