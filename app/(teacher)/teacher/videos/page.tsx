import type { Metadata } from "next"
import { VideosManageView } from "@/components/teacher/videos-manage"

export const metadata: Metadata = { title: "ভিডিও ক্লাস" }

export default function TeacherVideosPage() {
  return <VideosManageView />
}
