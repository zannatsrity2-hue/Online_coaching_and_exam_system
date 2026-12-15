import type { Metadata } from "next"
import { ReportsView } from "@/components/admin/reports-view"

export const metadata: Metadata = { title: "রিপোর্ট" }

export default function AdminReportsPage() {
  return <ReportsView />
}
