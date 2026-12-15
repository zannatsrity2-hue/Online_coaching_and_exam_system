import type { Metadata } from "next"
import { NotificationsView } from "@/components/account/notifications-view"


export const metadata: Metadata = { title: "নোটিফিকেশন" }

export default function Page() {
  return (
    <>
      <NotificationsView />
    </>
  )
}
