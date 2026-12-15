import type { Metadata } from "next"
import { VideosView } from "@/components/student/video-views"

export const metadata: Metadata = { title: "ভিডিও ক্লাস" }

export default function VideosPage() {
  return <VideosView />
}
