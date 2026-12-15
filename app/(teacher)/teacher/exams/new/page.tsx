import type { Metadata } from "next"
import { NewExamView } from "@/components/teacher/exam-editor"

export const metadata: Metadata = { title: "নতুন পরীক্ষা" }

export default function NewExamPage() {
  return <NewExamView />
}
