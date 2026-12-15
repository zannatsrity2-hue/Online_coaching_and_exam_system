/**
 * In-memory mock database. Only lib/api.ts may import this folder.
 *
 * The demo user's own activity (attempts, doubts, registrations, chat messages, read notifications,
 * learned mistakes, watched videos, preferences, profile edits) is saved to localStorage, so it
 * survives a reload. Reset the demo with localStorage.removeItem("countdown.mockdb.v2").
 */
import type { Attempt } from "@/types/exam"
import type { Doubt } from "@/types/doubt"
import type { Message } from "@/types/chat"
import type { NotificationPrefs, User } from "@/types/user"
import { batches, demoUsers, placeholderStudents } from "./users"
import { chapters, subjects, topics } from "./syllabus"
import { questions } from "./questions"
import { buildAttempts, buildExams, CHAPTER_TESTS, chapterTestId, examStatus, mistakesExamId, questionsForExam, resolveExam } from "./exams"
import {
  buildDoubts,
  buildLeaderboard,
  buildMessages,
  buildNotifications,
  buildTeacherNotifications,
  chatRooms,
  videos,
} from "./community"
import { publicContent } from "./content"
import { computeMistakes, computeProgress, toChapterProgress, toSubjectProgress, toTopicProgress } from "./progress"

/** v2: Phase 3 added more seed attempts; bumping the key lets everyone see them. */
const KEY = "countdown.mockdb.v2"

type Saved = {
  attempts: Attempt[]
  doubts: Doubt[]
  registrations: string[]
  readNotifications: string[]
  messages: Message[]
  reportedMessages: string[]
  learned: string[]
  watched: string[]
  prefs: Record<string, NotificationPrefs>
  users: Record<string, Partial<User>>
}

function load(): Partial<Saved> {
  if (typeof window === "undefined") return {}
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Partial<Saved>
  } catch {
    return {}
  }
}

export const DEFAULT_PREFS: NotificationPrefs = { examReminders: true, results: true, doubtReplies: true, notices: true }

function createDb() {
  const saved = load()
  const read = new Set(saved.readNotifications ?? [])
  const markRead = <T extends { id: string; read: boolean }>(n: T) => (read.has(n.id) ? { ...n, read: true } : n)
  const reported = new Set(saved.reportedMessages ?? [])
  const watched = saved.watched
  const userEdits = saved.users ?? {}
  return {
    users: [...Object.values(demoUsers), ...placeholderStudents].map((u) => ({ ...u, ...userEdits[u.id] })),
    batches,
    subjects,
    chapters,
    topics,
    questions,
    exams: buildExams(),
    attempts: saved.attempts ?? buildAttempts(),
    registrations: saved.registrations ?? [],
    notifications: buildNotifications().map(markRead),
    teacherNotifications: buildTeacherNotifications().map(markRead),
    chatRooms,
    messages: (saved.messages ?? buildMessages()).map((m) => (reported.has(m.id) ? { ...m, reported: true } : m)),
    doubts: saved.doubts ?? buildDoubts(),
    videos: videos.map((v) => (watched ? { ...v, watched: watched.includes(v.id) } : v)),
    learned: saved.learned ?? [],
    prefs: saved.prefs ?? {},
    userEdits,
    publicContent,
  }
}

export const db = createDb()

/** Save the demo user's activity after a mock mutation. */
export function persist() {
  if (typeof window === "undefined") return
  const data: Saved = {
    attempts: db.attempts,
    doubts: db.doubts,
    registrations: db.registrations,
    readNotifications: [...db.notifications, ...db.teacherNotifications].filter((n) => n.read).map((n) => n.id),
    messages: db.messages,
    reportedMessages: db.messages.filter((m) => m.reported).map((m) => m.id),
    learned: db.learned,
    watched: db.videos.filter((v) => v.watched).map((v) => v.id),
    prefs: db.prefs,
    users: db.userEdits,
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

/** Any exam by id, including rebuildable chapter tests (ct-…), retests (rt-…) and mistake practice (mk-…). */
export const findExam = (id: string) => resolveExam(id, db.exams, db.attempts)

/** Progress computed from the user's attempts, plus the older per-level shapes. */
export function progressFor(userId: string) {
  const report = computeProgress(db, userId)
  return {
    report,
    chapterProgress: toChapterProgress(report),
    topicProgress: toTopicProgress(report),
    subjectProgress: toSubjectProgress(report),
  }
}

export const mistakesFor = (userId: string) => computeMistakes(db, userId, db.learned)

export { buildLeaderboard, CHAPTER_TESTS, chapterTestId, demoUsers, examStatus, mistakesExamId, questionsForExam }
