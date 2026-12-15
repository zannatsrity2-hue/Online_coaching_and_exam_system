import type { Metadata } from "next"
import { TeacherExamsView } from "@/components/teacher/exams-list"

export const metadata: Metadata = { title: "পরীক্ষা" }

export default function TeacherExamsPage() {
  return <TeacherExamsView />
}
