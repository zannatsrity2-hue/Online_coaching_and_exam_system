import type { Metadata } from "next"
import { EditExamView } from "@/components/teacher/exam-editor"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "পরীক্ষা এডিট" }

export default function EditExamPage() {
  return (
    <RouteSuspense>
      <EditExamView />
    </RouteSuspense>
  )
}
