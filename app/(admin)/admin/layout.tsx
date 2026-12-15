import type { Metadata } from "next"
import { RequireRole } from "@/components/layout/require-role"
import { AdminShell } from "@/components/layout/panel-shells"

export const metadata: Metadata = { robots: { index: false } }

// Teachers send notices from /teacher/notices (same page, their own batches only).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell>
      <RequireRole allow="admin">{children}</RequireRole>
    </AdminShell>
  )
}
