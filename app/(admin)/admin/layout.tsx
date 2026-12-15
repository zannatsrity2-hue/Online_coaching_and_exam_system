import type { Metadata } from "next"
import { RequireRole } from "@/components/layout/require-role"
import { AdminShell } from "@/components/layout/panel-shells"

export const metadata: Metadata = { robots: { index: false } }

// TODO(phase 5): /admin/notices must also allow teachers (for their own batches).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell>
      <RequireRole allow="admin">{children}</RequireRole>
    </AdminShell>
  )
}
