import type { Metadata } from "next"
import { TeacherDashboardView } from "@/components/teacher/teacher-dashboard"

export const metadata: Metadata = { title: "শিক্ষক ড্যাশবোর্ড" }

export default function TeacherDashboardPage() {
  return <TeacherDashboardView />
}
