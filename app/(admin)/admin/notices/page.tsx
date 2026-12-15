import type { Metadata } from "next"
import { NoticesView } from "@/components/admin/notices-view"

export const metadata: Metadata = { title: "নোটিশ" }

export default function NoticesPage() {
  return <NoticesView />
}
