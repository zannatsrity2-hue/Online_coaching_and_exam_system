import type { Metadata } from "next"
import { PhasePlaceholder } from "@/components/layout/phase-placeholder"

export const metadata: Metadata = { title: "শিক্ষক ড্যাশবোর্ড" }

// TODO(phase 4): teacher dashboard.
export default function TeacherDashboardPage() {
  return (
    <>
      <h1 className="text-h2 mb-6">ড্যাশবোর্ড</h1>
      <PhasePlaceholder title="শিক্ষক ড্যাশবোর্ড" phase={4} />
    </>
  )
}
