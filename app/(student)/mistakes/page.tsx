import type { Metadata } from "next"
import { MistakesView } from "@/components/student/mistakes-view"

export const metadata: Metadata = { title: "ভুলের খাতা" }

export default function MistakesPage() {
  return <MistakesView />
}
