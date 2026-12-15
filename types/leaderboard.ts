export type LeaderboardPeriod = "daily" | "weekly" | "monthly"

export type LeaderboardEntry = {
  rank: number
  userId: string
  name: string
  institution?: string
  score: number
  /** 0–1 */
  accuracy: number
}

export type Leaderboard = {
  period: LeaderboardPeriod
  entries: LeaderboardEntry[]
  /** The signed-in student's own row, even outside the top list. */
  me?: LeaderboardEntry
}
