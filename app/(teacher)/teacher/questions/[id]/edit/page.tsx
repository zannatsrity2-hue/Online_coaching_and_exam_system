import type { Metadata } from "next"
import { EditQuestionView } from "@/components/teacher/question-form"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "প্রশ্ন এডিট" }

export default function EditQuestionPage() {
  return (
    <RouteSuspense>
      <EditQuestionView />
    </RouteSuspense>
  )
}
