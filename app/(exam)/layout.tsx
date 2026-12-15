import type { Metadata } from "next"
import { RequireRole } from "@/components/layout/require-role"

export const metadata: Metadata = { robots: { index: false } }

/** Focused exam-room layout: no navigation at all. */
export default function ExamRoomLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col bg-al-0">
      <RequireRole allow="student">{children}</RequireRole>
    </main>
  )
}
