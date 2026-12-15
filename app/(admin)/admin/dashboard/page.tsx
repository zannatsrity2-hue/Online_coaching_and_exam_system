import type { Metadata } from "next"
import { PhasePlaceholder } from "@/components/layout/phase-placeholder"

export const metadata: Metadata = { title: "অ্যাডমিন ড্যাশবোর্ড" }

// TODO(phase 5): admin dashboard.
export default function AdminDashboardPage() {
  return (
    <>
      <h1 className="text-h2 mb-6">ড্যাশবোর্ড</h1>
      <PhasePlaceholder title="অ্যাডমিন ড্যাশবোর্ড" phase={5} />
    </>
  )
}
