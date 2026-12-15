import type { Metadata } from "next"
import { ChapterListView } from "@/components/student/syllabus-views"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "অধ্যায়ের তালিকা" }

export default function ChapterListPage() {
  return (
    <RouteSuspense>
      <ChapterListView />
    </RouteSuspense>
  )
}
