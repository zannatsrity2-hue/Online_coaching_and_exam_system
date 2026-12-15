import type { Metadata } from "next"
import { AdminDashboardView } from "@/components/admin/admin-dashboard"

export const metadata: Metadata = { title: "অ্যাডমিন ড্যাশবোর্ড" }

export default function AdminDashboardPage() {
  return <AdminDashboardView />
}
