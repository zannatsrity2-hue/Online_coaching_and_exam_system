import type { Metadata } from "next"
import { ExamReportView } from "@/components/teacher/exam-report"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "পরীক্ষার রিপোর্ট" }

export default function ExamReportPage() {
  return (
    <RouteSuspense>
      <ExamReportView />
    </RouteSuspense>
  )
}
