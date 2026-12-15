import type { Metadata } from "next"
import { VideoPlayerView } from "@/components/student/video-views"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "ভিডিও ক্লাস" }

export default function VideoPlayerPage() {
  return (
    <RouteSuspense>
      <VideoPlayerView />
    </RouteSuspense>
  )
}
