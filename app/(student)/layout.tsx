import type { Metadata } from "next"
import { RequireRole } from "@/components/layout/require-role"
import { StudentShell } from "@/components/layout/student-shell"

export const metadata: Metadata = { robots: { index: false } }

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <StudentShell>
      <RequireRole allow="student">{children}</RequireRole>
    </StudentShell>
  )
}
