/**
 * In-memory mock database. Only lib/api.ts may import this folder.
 *
 * The demo user's own activity (attempts, doubts, registrations, chat messages, read notifications,
 * learned mistakes, watched videos, preferences, profile edits) is saved to localStorage, so it
 * survives a reload. Reset the demo with localStorage.removeItem("countdown.mockdb.v2").
 */
import type { Attempt, Exam } from "@/types/exam"
import type { Question } from "@/types/question"
import type { Video } from "@/types/video"
import type { Doubt } from "@/types/doubt"
import type { Message } from "@/types/chat"
import type { Batch, NotificationPrefs, User } from "@/types/user"
import type { Chapter, Subject, Topic } from "@/types/syllabus"
import type { ModerationLogEntry, Notice, SiteSettings } from "@/types/admin"
import { siteConfig } from "@/config/site"
import { batches, demoUsers, placeholderStudents, placeholderTeachers } from "./users"
import { chapters, subjects, topics } from "./syllabus"
import { questions } from "./questions"
import { buildAttempts, buildExams, CHAPTER_TESTS, chapterTestId, examStatus, mistakesExamId, questionsForExam, resolveExam } from "./exams"
import {
  buildDoubts,
  buildLeaderboard,
  buildMessages,
  buildNotices,
  buildNotifications,
  buildTeacherNotifications,
  chatRooms,
  videos,
} from "./community"
import { publicContent } from "./content"
import { buildClassAttempts, isClassAttempt } from "./class-attempts"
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
  /** Teacher edits (Phase 4). */
  questions: Question[]
  customExams: Exam[]
  examOverrides: Record<string, Partial<Exam>>
  deletedExams: string[]
  videos: Video[]
  /** Admin edits (Phase 5). */
  newUsers: User[]
  batches: Batch[]
  syllabus: { subjects: Subject[]; chapters: Chapter[]; topics: Topic[] }
  notices: Notice[]
  deletedMessages: string[]
  modLog: ModerationLogEntry[]
  settings: SiteSettings
}

function load(): Partial<Saved> {
  if (typeof window === "undefined") return {}
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Partial<Saved>
  } catch {
    return {}
  }
}

/** Site settings as shipped: config/site.ts plus the home-page content. */
export function defaultSettings(): SiteSettings {
  return {
    brandName: siteConfig.name,
    heroExams: siteConfig.heroExams.map((e) => ({ ...e })),
    heroDatesNote: siteConfig.heroDatesNote,
    stats: publicContent.stats,
    teachers: publicContent.teachers,
    testimonials: publicContent.testimonials,
    faq: publicContent.faq,
    contact: { ...siteConfig.contact },
    social: { ...siteConfig.social },
    leaderboard: { minAnswered: 10, topCount: 10, includePractice: true },
  }
}

/** Replace a shared seed array's contents in place, so modules holding a reference see the edit. */
function replaceAll<T>(target: T[], next: T[] | undefined) {
  if (next) target.splice(0, target.length, ...next)
}

export const DEFAULT_PREFS: NotificationPrefs = { examReminders: true, results: true, doubtReplies: true, notices: true }

function createDb() {
  const saved = load()
  const read = new Set(saved.readNotifications ?? [])
  const markRead = <T extends { id: string; read: boolean }>(n: T) => (read.has(n.id) ? { ...n, read: true } : n)
  const reported = new Set(saved.reportedMessages ?? [])
  const watched = saved.watched
  const userEdits = saved.users ?? {}
  // The question bank is one shared array (exams.ts reads it too), so teacher edits are applied in place.
  if (saved.questions?.length) questions.splice(0, questions.length, ...saved.questions)
  // Same for the syllabus and batches, which admins can edit.
  replaceAll(subjects, saved.syllabus?.subjects)
  replaceAll(chapters, saved.syllabus?.chapters)
  replaceAll(topics, saved.syllabus?.topics)
  replaceAll(batches, saved.batches)
  const deletedMessages = saved.deletedMessages ?? []
  const seedMessages = buildMessages()
  // Seed messages added in later phases appear even when older messages were saved.
  const messages = saved.messages
    ? [...saved.messages, ...seedMessages.filter((m) => !deletedMessages.includes(m.id) && !saved.messages?.some((x) => x.id === m.id))].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    : seedMessages
  const examOverrides = saved.examOverrides ?? {}
  const deletedExams = saved.deletedExams ?? []
  return {
    users: [...Object.values(demoUsers), ...placeholderTeachers, ...placeholderStudents, ...(saved.newUsers ?? [])].map((u) => ({ ...u, ...userEdits[u.id] })),
    batches,
    subjects,
    chapters,
    topics,
    questions,
    exams: [
      ...buildExams().filter((e) => !deletedExams.includes(e.id)).map((e) => ({ ...e, ...examOverrides[e.id] })),
      ...(saved.customExams ?? []).filter((e) => !deletedExams.includes(e.id)),
    ],
    examOverrides,
    deletedExams,
    attempts: [...(saved.attempts ?? buildAttempts()).filter((a) => !isClassAttempt(a)), ...buildClassAttempts()],
    registrations: saved.registrations ?? [],
    notifications: buildNotifications().map(markRead),
    teacherNotifications: buildTeacherNotifications().map(markRead),
    chatRooms,
    messages: messages.map((m) => (reported.has(m.id) ? { ...m, reported: true } : m)),
    doubts: saved.doubts ?? buildDoubts(),
    videos: saved.videos ?? videos.map((v) => (watched ? { ...v, watched: watched.includes(v.id) } : v)),
    learned: saved.learned ?? [],
    prefs: saved.prefs ?? {},
    userEdits,
    publicContent,
    notices: saved.notices ?? buildNotices(),
    /** Read state of notice notifications (ids "notice-…"). */
    readNoticeIds: [...read].filter((id) => id.startsWith("notice-")),
    deletedMessages,
    modLog: saved.modLog ?? [],
    settings: saved.settings ?? defaultSettings(),
  }
}

export const db = createDb()

/** Save the demo user's activity after a mock mutation. */
export function persist() {
  if (typeof window === "undefined") return
  const data: Saved = {
    attempts: db.attempts.filter((a) => !isClassAttempt(a)),
    doubts: db.doubts,
    registrations: db.registrations,
    readNotifications: [...[...db.notifications, ...db.teacherNotifications].filter((n) => n.read).map((n) => n.id), ...db.readNoticeIds],
    messages: db.messages,
    reportedMessages: db.messages.filter((m) => m.reported).map((m) => m.id),
    learned: db.learned,
    watched: db.videos.filter((v) => v.watched).map((v) => v.id),
    prefs: db.prefs,
    users: db.userEdits,
    questions: db.questions,
    customExams: db.exams.filter((e) => e.id.startsWith("te-")),
    examOverrides: db.examOverrides,
    deletedExams: db.deletedExams,
    videos: db.videos,
    newUsers: db.users.filter((u) => u.id.startsWith("u-new-")),
    batches: db.batches,
    syllabus: { subjects: db.subjects, chapters: db.chapters, topics: db.topics },
    notices: db.notices,
    deletedMessages: db.deletedMessages,
    modLog: db.modLog,
    settings: db.settings,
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
export * from "./admin"
