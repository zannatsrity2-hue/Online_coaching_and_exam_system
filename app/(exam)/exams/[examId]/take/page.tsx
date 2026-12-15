import type { Metadata } from "next"
import { ExamRoom } from "@/components/exam/exam-room"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "পরীক্ষা চলছে" }

export default function ExamRoomPage() {
  return (
    <RouteSuspense>
      <ExamRoom />
    </RouteSuspense>
  )
}
