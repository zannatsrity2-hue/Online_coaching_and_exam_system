import type { Metadata } from "next"
import { HistoryView } from "@/components/student/exam-lists"

export const metadata: Metadata = { title: "পরীক্ষার ইতিহাস" }

export default function HistoryPage() {
  return <HistoryView />
}
