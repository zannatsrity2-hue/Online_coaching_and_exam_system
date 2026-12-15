import type { Metadata } from "next"
import { DoubtThreadView } from "@/components/student/doubts-views"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "সন্দেহ" }

export default function DoubtThreadPage() {
  return (
    <RouteSuspense>
      <DoubtThreadView />
    </RouteSuspense>
  )
}
