/**
 * In-memory mock database. Only lib/api.ts may import this folder.
 *
 * The student's own activity (attempts, doubts, live-exam registrations, read notifications)
 * is saved to localStorage, so a submitted exam's result survives a page reload in the demo.
 * Clear it with localStorage.removeItem("countdown.mockdb.v1").
 */
import type { Attempt } from "@/types/exam"
import type { Doubt } from "@/types/doubt"
import { batches, demoUsers, placeholderStudents } from "./users"
import { chapters, subjects, topics } from "./syllabus"
import { questions } from "./questions"
import { buildAttempts, buildExams, CHAPTER_TESTS, chapterTestId, examStatus, questionsForExam, resolveExam } from "./exams"
import { buildDoubts, buildLeaderboard, buildMessages, buildNotifications, chatRooms, videos } from "./community"
import { buildChapterProgress, buildSubjectProgress, buildTopicProgress, publicContent } from "./content"

const KEY = "countdown.mockdb.v1"

type Saved = {
  attempts: Attempt[]
  doubts: Doubt[]
  registrations: string[]
  readNotifications: string[]
}

function load(): Partial<Saved> {
  if (typeof window === "undefined") return {}
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Partial<Saved>
  } catch {
    return {}
  }
}

function createDb() {
  const saved = load()
  const notifications = buildNotifications().map((n) => (saved.readNotifications?.includes(n.id) ? { ...n, read: true } : n))
  return {
    users: [...Object.values(demoUsers), ...placeholderStudents],
    batches,
    subjects,
    chapters,
    topics,
    questions,
    exams: buildExams(),
    attempts: saved.attempts ?? buildAttempts(),
    registrations: saved.registrations ?? [],
    notifications,
    chatRooms,
    messages: buildMessages(),
    doubts: saved.doubts ?? buildDoubts(),
    videos,
    publicContent,
    chapterProgress: buildChapterProgress(),
    topicProgress: buildTopicProgress(),
    subjectProgress: buildSubjectProgress(),
  }
}

export const db = createDb()

/** Save the student's activity after a mock mutation. */
export function persist() {
  if (typeof window === "undefined") return
  const data: Saved = {
    attempts: db.attempts,
    doubts: db.doubts,
    registrations: db.registrations,
    readNotifications: db.notifications.filter((n) => n.read).map((n) => n.id),
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

/** Any exam by id, including rebuildable chapter tests (ct-…) and retests (rt-…). */
export const findExam = (id: string) => resolveExam(id, db.exams, db.attempts)

export { buildLeaderboard, CHAPTER_TESTS, chapterTestId, demoUsers, examStatus, questionsForExam }
