import type { Metadata } from "next"
import { SiteSettingsView } from "@/components/admin/site-settings"

export const metadata: Metadata = { title: "সাইট সেটিংস" }

export default function AdminSettingsPage() {
  return <SiteSettingsView />
}
