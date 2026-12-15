import type { Metadata } from "next"
import { ProfileView } from "@/components/account/profile-view"
import { StudentPage } from "@/components/layout/page-header"

export const metadata: Metadata = { title: "প্রোফাইল ও সেটিংস" }

export default function Page() {
  return (
    <StudentPage>
      <ProfileView />
    </StudentPage>
  )
}
