import type { Metadata } from "next"
import { NotificationsView } from "@/components/account/notifications-view"
import { StudentPage } from "@/components/layout/page-header"

export const metadata: Metadata = { title: "নোটিফিকেশন" }

export default function Page() {
  return (
    <StudentPage>
      <NotificationsView />
    </StudentPage>
  )
}
