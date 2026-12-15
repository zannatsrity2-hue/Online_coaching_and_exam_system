import type { Metadata } from "next"
import { ExamInstructionsView } from "@/components/student/exam-instructions"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "পরীক্ষার নিয়ম" }

export default function ExamInstructionsPage() {
  return (
    <RouteSuspense>
      <ExamInstructionsView />
    </RouteSuspense>
  )
}
