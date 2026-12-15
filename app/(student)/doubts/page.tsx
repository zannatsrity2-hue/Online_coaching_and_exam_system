import type { Metadata } from "next"
import { DoubtsListView } from "@/components/student/doubts-views"

export const metadata: Metadata = { title: "আমার সন্দেহ" }

export default function DoubtsPage() {
  return <DoubtsListView />
}
