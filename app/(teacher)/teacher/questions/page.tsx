import type { Metadata } from "next"
import { QuestionBankView } from "@/components/teacher/question-bank"

export const metadata: Metadata = { title: "প্রশ্নব্যাংক" }

export default function QuestionBankPage() {
  return <QuestionBankView />
}
