import type { Metadata } from "next"
import { RequireRole } from "@/components/layout/require-role"
import { TeacherShell } from "@/components/layout/panel-shells"

export const metadata: Metadata = { robots: { index: false } }

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <TeacherShell>
      <RequireRole allow="teacher">{children}</RequireRole>
    </TeacherShell>
  )
}
