import type { Metadata } from "next"
import { ProgressView } from "@/components/student/progress-view"

export const metadata: Metadata = { title: "অগ্রগতি" }

export default function ProgressPage() {
  return <ProgressView />
}
