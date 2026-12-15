import type { Metadata } from "next"
import { StudentPerformanceView } from "@/components/teacher/student-performance"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "শিক্ষার্থীর অগ্রগতি" }

export default function StudentPerformancePage() {
  return (
    <RouteSuspense>
      <StudentPerformanceView />
    </RouteSuspense>
  )
}
