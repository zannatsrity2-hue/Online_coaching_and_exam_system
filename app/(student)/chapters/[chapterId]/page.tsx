import type { Metadata } from "next"
import { ChapterDetailView } from "@/components/student/syllabus-views"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "অধ্যায়" }

export default function ChapterDetailPage() {
  return (
    <RouteSuspense>
      <ChapterDetailView />
    </RouteSuspense>
  )
}
