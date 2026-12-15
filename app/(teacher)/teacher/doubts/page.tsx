import type { Metadata } from "next"
import { DoubtsInboxView } from "@/components/teacher/doubts-inbox"

export const metadata: Metadata = { title: "সন্দেহের ইনবক্স" }

export default function TeacherDoubtsPage() {
  return <DoubtsInboxView />
}
