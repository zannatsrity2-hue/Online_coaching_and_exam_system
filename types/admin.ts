import type { Message } from "./chat"
import type { Level } from "./syllabus"
import type { Batch, User } from "./user"
import type { FaqItem, HomeStat, Teacher, Testimonial } from "./site"

/** Page 35. Counts for the tiles plus two small series. */
export type AdminDashboard = {
  students: number
  teachers: number
  batches: number
  /** Distinct students who submitted an exam or sent a chat message today (Dhaka time). */
  activeToday: number
  /** Live exams whose start falls in the last 7 days or the next 7 days. */
  examsThisWeek: number
  pendingReports: number
  /** Submitted attempts per day, oldest first, last 14 days. `day` is YYYY-MM-DD. */
  attemptsPerDay: { day: string; count: number }[]
  studentsPerBatch: { batchId: string; name: string; count: number }[]
}

/** Add or edit a student or teacher (page 36). */
export type UserInput = {
  name: string
  role: "student" | "teacher"
  phone: string
  email?: string
  institution?: string
  level?: Level
  examYear?: number
  batchIds: string[]
  subjectIds?: string[]
}

export type AdminUser = User & { batchNames: string[] }

/** Page 37. */
export type BatchInput = Pick<Batch, "name" | "code" | "level">
export type BatchWithPeople = Batch & { teacherNames: string[] }

/** Page 38: one syllabus edit. */
export type SyllabusNodeKind = "subject" | "chapter" | "topic"
export type SyllabusEdit =
  | { op: "add"; kind: SyllabusNodeKind; parentId: string; name: string }
  | { op: "rename"; kind: SyllabusNodeKind; id: string; name: string }
  | { op: "move"; kind: SyllabusNodeKind; id: string; dir: -1 | 1 }
  | { op: "delete"; kind: SyllabusNodeKind; id: string }

/** Page 39. Mirrors the planned Django `Notice` model. */
export type NoticeAudience = { kind: "all" } | { kind: "batches"; batchIds: string[] }
export type Notice = {
  id: string
  title: string
  body: string
  audience: NoticeAudience
  /** When it goes out (ISO). Equal to createdAt for "send now". */
  sendAt: string
  authorId: string
  authorName: string
  authorRole: "admin" | "teacher"
  createdAt: string
}
export type NoticeInput = Pick<Notice, "title" | "body" | "audience"> & { sendAt?: string }

/** Page 40. Everything is limited to attempts submitted inside [from, to]. */
export type ReportRange = { from: string; to: string }
export type AdminReports = {
  range: ReportRange
  /** Distinct students with at least one attempt in the range. */
  students: number
  batches: { batchId: string; name: string; students: number; participants: number; attempts: number; avgPercent: number | null }[]
  subjects: { subjectId: string; name: string; level: Level; attempts: number; avgPercent: number | null }[]
  participation: { day: string; attempts: number; students: number }[]
}

/** Page 41. A reported message with up to two messages before and one after it. */
export type ModerationItem = {
  message: Message
  roomName: string
  context: Message[]
  senderMutedUntil?: string
}
export type ModerationAction = "delete" | "mute" | "dismiss"
export type ModerationLogEntry = { id: string; messageId: string; action: ModerationAction; senderName: string; text: string; at: string; muteHours?: number }

/** Page 42. In mock mode these are saved in the browser only; the public site reads config/site.ts. */
export type HeroExamSetting = { id: "ssc" | "hsc" | "admission"; label: string; date: string; start: string }
export type LeaderboardRules = {
  /** A student needs at least this many answers in the period to be ranked. */
  minAnswered: number
  /** How many rows the leaderboard lists before the pinned own row. */
  topCount: number
  includePractice: boolean
}
export type SiteSettings = {
  brandName: string
  heroExams: HeroExamSetting[]
  heroDatesNote: string
  stats: HomeStat[]
  teachers: Teacher[]
  testimonials: Testimonial[]
  faq: FaqItem[]
  contact: { phone: string; email: string; address: string; officeHours: string; mapEmbedUrl: string }
  social: { facebook: string; youtube: string }
  leaderboard: LeaderboardRules
  updatedAt?: string
}
