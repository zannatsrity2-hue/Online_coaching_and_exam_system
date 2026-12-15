import type { Exam } from "@/types/exam"
import type { LeaderboardPeriod } from "@/types/leaderboard"
import type { Level } from "@/types/syllabus"

/**
 * React Query keys in one place, so invalidation stays consistent.
 * Usage: useQuery({ queryKey: qk.syllabus.subjects("ssc"), queryFn: () => api.syllabus.subjects("ssc") })
 */
export const qk = {
  me: ["me"] as const,
  publicContent: ["site", "public"] as const,
  syllabus: {
    tree: ["syllabus", "tree"] as const,
    subjects: (level: Level) => ["syllabus", "subjects", level] as const,
    subject: (id: string) => ["syllabus", "subject", id] as const,
    chapters: (subjectId: string) => ["syllabus", "chapters", subjectId] as const,
    chapter: (id: string) => ["syllabus", "chapter", id] as const,
    topics: (chapterId: string) => ["syllabus", "topics", chapterId] as const,
  },
  exams: {
    all: ["exams"] as const,
    list: (params: { type?: Exam["type"]; level?: Level; subjectId?: string; chapterId?: string } = {}) =>
      ["exams", "list", params] as const,
    detail: (id: string) => ["exams", "detail", id] as const,
    questions: (id: string) => ["exams", "questions", id] as const,
  },
  attempts: {
    all: ["attempts"] as const,
    list: ["attempts", "list"] as const,
    result: (id: string) => ["attempts", "result", id] as const,
  },
  progress: {
    all: ["progress"] as const,
    overview: ["progress", "overview"] as const,
    report: ["progress", "report"] as const,
    chapters: (subjectId?: string) => ["progress", "chapters", subjectId ?? "all"] as const,
    topics: (chapterId: string) => ["progress", "topics", chapterId] as const,
  },
  leaderboard: (period: LeaderboardPeriod, filters: { batchId?: string; subjectId?: string } = {}) =>
    ["leaderboard", period, filters] as const,
  notifications: ["notifications"] as const,
  mistakes: ["mistakes"] as const,
  questions: {
    all: ["questions"] as const,
    list: (filters: object = {}) => ["questions", "list", filters] as const,
    detail: (id: string) => ["questions", id] as const,
  },
  teacher: {
    all: ["teacher"] as const,
    dashboard: ["teacher", "dashboard"] as const,
    exams: ["teacher", "exams"] as const,
    exam: (id: string) => ["teacher", "exam", id] as const,
    report: (id: string) => ["teacher", "report", id] as const,
    student: (id: string) => ["teacher", "student", id] as const,
    doubts: ["teacher", "doubts"] as const,
    videos: ["teacher", "videos"] as const,
  },
  admin: {
    all: ["admin"] as const,
    dashboard: ["admin", "dashboard"] as const,
    users: ["admin", "users"] as const,
    batches: ["admin", "batches"] as const,
    reports: (range: { from: string; to: string }) => ["admin", "reports", range] as const,
    moderation: ["admin", "moderation"] as const,
    settings: ["admin", "settings"] as const,
  },
  notices: ["notices"] as const,
  myBatches: ["batches", "mine"] as const,
  prefs: ["profile", "prefs"] as const,
  chat: {
    rooms: ["chat", "rooms"] as const,
    messages: (roomId: string) => ["chat", "messages", roomId] as const,
  },
  doubts: {
    all: ["doubts"] as const,
    detail: (id: string) => ["doubts", id] as const,
  },
  videos: {
    all: ["videos"] as const,
    list: (filters: { subjectId?: string; chapterId?: string } = {}) => ["videos", "list", filters] as const,
    detail: (id: string) => ["videos", id] as const,
  },
}
