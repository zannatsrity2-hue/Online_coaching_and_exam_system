import type { Metadata } from "next"
import { LiveExamsView } from "@/components/student/exam-lists"

export const metadata: Metadata = { title: "লাইভ পরীক্ষা" }

export default function LiveExamsPage() {
  return <LiveExamsView />
}
