import type { Metadata } from "next"
import { SubjectsView } from "@/components/student/syllabus-views"

export const metadata: Metadata = { title: "বিষয়" }

export default function SubjectsPage() {
  return <SubjectsView />
}
