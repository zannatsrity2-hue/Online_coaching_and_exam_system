import type { Metadata } from "next"
import { LeaderboardView } from "@/components/student/leaderboard-view"

export const metadata: Metadata = { title: "লিডারবোর্ড" }

export default function LeaderboardPage() {
  return <LeaderboardView />
}
