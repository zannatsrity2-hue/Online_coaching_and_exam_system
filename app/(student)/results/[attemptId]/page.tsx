import type { Metadata } from "next"
import { ResultView } from "@/components/student/result-view"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "ফলাফল ও সমাধান" }

export default function ResultPage() {
  return (
    <RouteSuspense>
      <ResultView />
    </RouteSuspense>
  )
}
