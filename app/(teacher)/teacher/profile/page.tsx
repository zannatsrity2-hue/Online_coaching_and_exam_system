import type { Metadata } from "next"
import { ProfileView } from "@/components/account/profile-view"


export const metadata: Metadata = { title: "প্রোফাইল ও সেটিংস" }

export default function Page() {
  return (
    <>
      <ProfileView />
    </>
  )
}
