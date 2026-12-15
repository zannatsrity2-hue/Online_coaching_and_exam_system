import type { Metadata } from "next"
import { StudentDashboard } from "@/components/student/dashboard"

export const metadata: Metadata = { title: "ড্যাশবোর্ড" }

export default function StudentDashboardPage() {
  return <StudentDashboard />
}
