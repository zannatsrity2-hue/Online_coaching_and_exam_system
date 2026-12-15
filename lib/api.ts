/**
 * The only data entry point for the app.
 *
 * NEXT_PUBLIC_USE_MOCK=true (default) → typed data from lib/mock with a 300–600 ms delay.
 * NEXT_PUBLIC_USE_MOCK=false          → the Django REST API at NEXT_PUBLIC_API_URL.
 *
 * Components never import lib/mock directly. To go live, implement the Django endpoints
 * with the paths below (or change them here) and flip the env flag.
 */
import { siteConfig } from "@/config/site"
import { authStore } from "@/lib/auth-store"
import { sleep } from "@/lib/utils"
import type { AuthSession, LoginInput, RegisterInput, Role, User } from "@/types/user"
import type { Chapter, ChapterProgress, Level, Subject, SubjectProgress, Topic, TopicProgress } from "@/types/syllabus"
import type { Attempt, AttemptResult, AttemptSummary, ChapterTestKind, Exam, ExamWithStatus, SubmitAnswersInput } from "@/types/exam"
import type { ExamQuestion, Question } from "@/types/question"
import type { Leaderboard, LeaderboardPeriod } from "@/types/leaderboard"
import type { Notification } from "@/types/notification"
import type { ChatRoom, Message } from "@/types/chat"
import type { CreateDoubtInput, Doubt } from "@/types/doubt"
import type { Video } from "@/types/video"
import type { ContactInput, PublicContent } from "@/types/site"

export const USE_MOCK = siteConfig.features.useMock
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "")

/** Error with a Bangla message safe to show in the UI. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown
  ) {
    super(message)
    this.name = "ApiError"
  }
}

type Query = Record<string, string | number | boolean | undefined>

async function request<T>(path: string, init: { method?: string; body?: unknown; query?: Query } = {}): Promise<T> {
  const url = new URL(`${API_URL}${path}`, typeof window === "undefined" ? siteConfig.url : window.location.origin)
  Object.entries(init.query ?? {}).forEach(([k, v]) => v !== undefined && url.searchParams.set(k, String(v)))
  const token = authStore.token()
  let res: Response
  try {
    res = await fetch(url, {
      method: init.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Token ${token}` } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    })
  } catch {
    throw new ApiError("সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না। ইন্টারনেট সংযোগ দেখো।", 0)
  }
  if (!res.ok) {
    const details: unknown = await res.json().catch(() => undefined)
    const message =
      res.status === 401 ? "আবার লগইন করো।" : res.status === 403 ? "এই কাজের অনুমতি নেই।" : res.status === 404 ? "খুঁজে পাওয়া যায়নি।" : "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করো।"
    throw new ApiError(message, res.status, details)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

/** Mock call: random 300–600 ms delay, then a deep copy so callers cannot mutate the mock db. */
async function mock<T>(fn: () => T | Promise<T>): Promise<T> {
  await sleep(300 + Math.random() * 300)
  return structuredClone(await fn())
}

/** Lazy-load the mock db so it never ships in the bundle when USE_MOCK is false. */
const mockDb = () => import("@/lib/mock")

/** Strip the answer, explanation and timestamps before a question reaches the exam room. */
function toExamQuestion(q: Question): ExamQuestion {
  return {
    id: q.id,
    level: q.level,
    subjectId: q.subjectId,
    chapterId: q.chapterId,
    topicId: q.topicId,
    text: q.text,
    imageUrl: q.imageUrl,
    options: q.options,
    source: q.source,
    difficulty: q.difficulty,
  }
}

function notFound(what: string): never {
  throw new ApiError(`${what} খুঁজে পাওয়া যায়নি।`, 404)
}

function currentUserId(): string {
  const s = authStore.get()
  if (!s) throw new ApiError("আবার লগইন করো।", 401)
  return s.user.id
}

export type { ExamWithStatus } from "@/types/exam"

type MockModule = Awaited<ReturnType<typeof mockDb>>

/** Add display status plus the signed-in student's registration and latest attempt. */
function withStatus(m: MockModule, e: Exam): ExamWithStatus {
  const uid = authStore.get()?.user.id
  const mine = uid ? m.db.attempts.find((a) => a.userId === uid && a.examId === e.id) : undefined
  return { ...e, status: m.examStatus(e), registered: m.db.registrations.includes(e.id), myAttemptId: mine?.id }
}

export type StudentOverview = {
  accuracy: number
  rank: number | null
  streakDays: number
  testsTaken: number
  subjects: SubjectProgress[]
  weakTopics: (TopicProgress & { topic: Topic; chapter: Chapter })[]
  lastChapter: (Chapter & { subject: Subject }) | null
}

export const api = {
  auth: {
    login: (input: LoginInput) =>
      USE_MOCK
        ? mock(async () => {
            const { demoUsers } = await mockDb()
            if (input.password.length < 6) throw new ApiError("ফোন/ইমেইল বা পাসওয়ার্ড ভুল।", 400)
            return { user: demoUsers.student, token: "mock-token-student" } satisfies AuthSession
          })
        : request<AuthSession>("/auth/login/", { method: "POST", body: input }),

    /** Mock mode only: sign in as the demo account of any role. */
    demoLogin: (role: Role) =>
      mock(async () => {
        if (!USE_MOCK) throw new ApiError("ডেমো লগইন শুধু মক মোডে চলে।", 400)
        const { demoUsers } = await mockDb()
        return { user: demoUsers[role], token: `mock-token-${role}` } satisfies AuthSession
      }),

    register: (input: RegisterInput) =>
      USE_MOCK
        ? mock(async () => {
            const { demoUsers } = await mockDb()
            const user: User = {
              ...demoUsers.student,
              name: input.name,
              phone: input.phone,
              email: input.email,
              level: input.level,
              examYear: input.examYear,
              institution: input.institution,
            }
            return { user, token: "mock-token-student" } satisfies AuthSession
          })
        : request<AuthSession>("/auth/register/", { method: "POST", body: input }),

    me: () =>
      USE_MOCK
        ? mock(() => authStore.get()?.user ?? notFound("ব্যবহারকারী"))
        : request<User>("/auth/me/"),

    requestOtp: (identifier: string) =>
      USE_MOCK ? mock(() => ({ sent: true, identifier })) : request<{ sent: boolean }>("/auth/otp/", { method: "POST", body: { identifier } }),

    verifyOtp: (identifier: string, otp: string) =>
      USE_MOCK
        ? mock(() => {
            if (otp !== "123456") throw new ApiError("OTP সঠিক নয়। আবার দেখে লেখো।", 400)
            return { ok: true, identifier }
          })
        : request<{ ok: boolean }>("/auth/otp/verify/", { method: "POST", body: { identifier, otp } }),

    resetPassword: (input: { identifier: string; otp: string; password: string }) =>
      USE_MOCK
        ? mock(() => {
            if (input.otp !== "123456") throw new ApiError("OTP সঠিক নয়।", 400)
            return { ok: true }
          })
        : request<{ ok: boolean }>("/auth/reset-password/", { method: "POST", body: input }),
  },

  site: {
    publicContent: () =>
      USE_MOCK ? mock(async () => (await mockDb()).db.publicContent) : request<PublicContent>("/site/public/"),

    /** Contact form on /about. */
    contact: (input: ContactInput) =>
      USE_MOCK ? mock(() => ({ ok: true, name: input.name })) : request<{ ok: boolean }>("/site/contact/", { method: "POST", body: input }),
  },

  syllabus: {
    subjects: (level: Level) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).db.subjects.filter((s) => s.level === level))
        : request<Subject[]>("/subjects/", { query: { level } }),

    subject: (id: string) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).db.subjects.find((s) => s.id === id) ?? notFound("বিষয়"))
        : request<Subject>(`/subjects/${id}/`),

    chapters: (subjectId: string) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).db.chapters.filter((c) => c.subjectId === subjectId))
        : request<Chapter[]>("/chapters/", { query: { subject: subjectId } }),

    chapter: (id: string) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).db.chapters.find((c) => c.id === id) ?? notFound("অধ্যায়"))
        : request<Chapter>(`/chapters/${id}/`),

    topics: (chapterId: string) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).db.topics.filter((t) => t.chapterId === chapterId))
        : request<Topic[]>("/topics/", { query: { chapter: chapterId } }),
  },

  exams: {
    list: (params: { type?: Exam["type"]; level?: Level; subjectId?: string; chapterId?: string } = {}) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            return m.db.exams
              .filter((e) => (!params.type || e.type === params.type) && (!params.level || e.level === params.level))
              .filter((e) => (!params.subjectId || e.subjectId === params.subjectId) && (!params.chapterId || e.chapterIds.includes(params.chapterId)))
              .map((e) => withStatus(m, e))
          })
        : request<ExamWithStatus[]>("/exams/", { query: params }),

    get: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            return withStatus(m, m.findExam(id) ?? notFound("পরীক্ষা"))
          })
        : request<ExamWithStatus>(`/exams/${id}/`),

    /** Questions without answers, for the exam room. */
    questions: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            return m.questionsForExam(m.findExam(id) ?? notFound("পরীক্ষা")).map(toExamQuestion)
          })
        : request<ExamQuestion[]>(`/exams/${id}/questions/`),

    /** Create (or reuse) a chapter test. Returns the exam to open. */
    chapterTest: (chapterId: string, kind: ChapterTestKind) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const e = m.findExam(m.chapterTestId(kind, chapterId)) ?? notFound("অধ্যায়")
            if (!e.questionCount) throw new ApiError("এই অধ্যায়ে এখনো এই ধরনের প্রশ্ন যোগ হয়নি।", 404)
            return withStatus(m, e)
          })
        : request<ExamWithStatus>(`/chapters/${chapterId}/tests/`, { method: "POST", body: { kind } }),

    /** Practice exam from the questions answered wrong or skipped in an attempt. */
    retest: (attemptId: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const e = m.findExam(`rt-${attemptId}`)
            if (!e) throw new ApiError("এই পরীক্ষায় কোনো ভুল নেই। দারুণ!", 400)
            return withStatus(m, e)
          })
        : request<ExamWithStatus>(`/attempts/${attemptId}/retest/`, { method: "POST" }),

    /** Sign up for an upcoming live exam. */
    register: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            currentUserId()
            if (!m.db.registrations.includes(id)) m.db.registrations.push(id)
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>(`/exams/${id}/register/`, { method: "POST" }),

    submit: (id: string, input: SubmitAnswersInput) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const e = m.findExam(id) ?? notFound("পরীক্ষা")
            const qs = m.questionsForExam(e)
            const answers = input.answers.map((a) => ({ ...a, isCorrect: qs.find((q) => q.id === a.questionId)?.correct === a.choice }))
            const correct = answers.filter((a) => a.isCorrect).length
            const skipped = answers.filter((a) => a.choice === null).length
            const wrong = answers.length - correct - skipped
            const timeTakenSec = answers.reduce((s, a) => s + a.timeSpentSec, 0)
            const attempt: Attempt = {
              id: `at-${Date.now()}`,
              examId: id,
              userId: currentUserId(),
              startedAt: new Date(Date.now() - timeTakenSec * 1000).toISOString(),
              submittedAt: new Date().toISOString(),
              score: Math.max(0, correct * e.settings.marksPerQuestion - wrong * e.settings.negativeMarking),
              totalMarks: qs.length * e.settings.marksPerQuestion,
              correct,
              wrong,
              skipped,
              timeTakenSec,
              // Mock rank for live exams: more correct answers, better rank.
              rank: e.type === "live" ? Math.max(1, 18 - correct * 2) : undefined,
              answers,
              tabSwitches: input.tabSwitches,
            }
            m.db.attempts.unshift(attempt)
            m.persist()
            return attempt
          })
        : request<Attempt>(`/exams/${id}/submit/`, { method: "POST", body: input }),
  },

  attempts: {
    list: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const uid = currentUserId()
            return m.db.attempts
              .filter((a) => a.userId === uid)
              .map((full): AttemptSummary => {
                const { answers, ...a } = full
                void answers
                const e = m.findExam(a.examId)
                return {
                  ...a,
                  exam: {
                    id: a.examId,
                    title: e?.title ?? "মুছে ফেলা পরীক্ষা",
                    type: e?.type ?? "practice",
                    level: e?.level ?? "ssc",
                    subjectId: e?.subjectId ?? "",
                    chapterIds: e?.chapterIds ?? [],
                  },
                }
              })
          })
        : request<AttemptSummary[]>("/attempts/"),

    result: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const a = m.db.attempts.find((x) => x.id === id) ?? notFound("ফলাফল")
            const exam = m.findExam(a.examId) ?? notFound("পরীক্ষা")
            const questions = m.questionsForExam(exam)
            const chapterIds = [...new Set(questions.map((q) => q.chapterId))]
            return {
              ...a,
              exam,
              questions,
              topics: m.db.topics.filter((t) => chapterIds.includes(t.chapterId)),
              chapters: m.db.chapters.filter((c) => chapterIds.includes(c.id)),
            } satisfies AttemptResult
          })
        : request<AttemptResult>(`/attempts/${id}/`),
  },

  progress: {
    overview: () =>
      USE_MOCK
        ? mock(async (): Promise<StudentOverview> => {
            const { db } = await mockDb()
            const weakTopics = db.topicProgress
              .filter((t) => t.accuracy < 0.6)
              .sort((a, b) => a.accuracy - b.accuracy)
              .slice(0, 3)
              .map((t) => {
                const topic = db.topics.find((x) => x.id === t.topicId) as Topic
                const chapter = db.chapters.find((c) => c.id === topic.chapterId) as Chapter
                return { ...t, topic, chapter }
              })
            const ch = db.chapters.find((c) => c.id === "ssc-phy-2") ?? null
            const subject = ch ? db.subjects.find((s) => s.id === ch.subjectId) : undefined
            return {
              accuracy: 0.68,
              rank: 23,
              streakDays: 5,
              testsTaken: db.attempts.length,
              subjects: db.subjectProgress,
              weakTopics,
              lastChapter: ch && subject ? { ...ch, subject } : null,
            }
          })
        : request<StudentOverview>("/progress/overview/"),

    chapters: (subjectId?: string) =>
      USE_MOCK
        ? mock(async () => {
            const { db } = await mockDb()
            return db.chapterProgress.filter((p) => !subjectId || p.chapterId.startsWith(`${subjectId}-`))
          })
        : request<ChapterProgress[]>("/progress/chapters/", { query: { subject: subjectId } }),

    topics: (chapterId: string) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).db.topicProgress.filter((t) => t.topicId.startsWith(`${chapterId}-`)))
        : request<TopicProgress[]>("/progress/topics/", { query: { chapter: chapterId } }),
  },

  leaderboard: {
    get: (period: LeaderboardPeriod, filters: { batchId?: string; subjectId?: string } = {}) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).buildLeaderboard(period))
        : request<Leaderboard>("/leaderboard/", { query: { period, batch: filters.batchId, subject: filters.subjectId } }),
  },

  notifications: {
    list: () =>
      USE_MOCK ? mock(async () => (await mockDb()).db.notifications) : request<Notification[]>("/notifications/"),

    markAllRead: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            m.db.notifications.forEach((n) => (n.read = true))
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>("/notifications/read-all/", { method: "POST" }),

    markRead: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const n = m.db.notifications.find((x) => x.id === id)
            if (n) n.read = true
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>(`/notifications/${id}/read/`, { method: "POST" }),
  },

  chat: {
    rooms: () => (USE_MOCK ? mock(async () => (await mockDb()).db.chatRooms) : request<ChatRoom[]>("/chat/rooms/")),

    messages: (roomId: string, after?: string) =>
      USE_MOCK
        ? mock(async () =>
            (await mockDb()).db.messages.filter((m) => m.roomId === roomId && (!after || m.createdAt > after))
          )
        : request<Message[]>(`/chat/rooms/${roomId}/messages/`, { query: { after } }),

    send: (roomId: string, text: string) =>
      USE_MOCK
        ? mock(async () => {
            const { db } = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const msg: Message = {
              id: `m-${Date.now()}`,
              roomId,
              senderId: me.id,
              senderName: me.name,
              senderRole: me.role,
              text,
              createdAt: new Date().toISOString(),
            }
            db.messages.push(msg)
            return msg
          })
        : request<Message>(`/chat/rooms/${roomId}/messages/`, { method: "POST", body: { text } }),
  },

  doubts: {
    list: () => (USE_MOCK ? mock(async () => (await mockDb()).db.doubts) : request<Doubt[]>("/doubts/")),

    get: (id: string) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).db.doubts.find((d) => d.id === id) ?? notFound("প্রশ্ন"))
        : request<Doubt>(`/doubts/${id}/`),

    create: (input: CreateDoubtInput) =>
      USE_MOCK
        ? mock(async () => {
            const { db } = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const q = db.questions.find((x) => x.id === input.questionId) ?? notFound("প্রশ্ন")
            const doubt: Doubt = {
              id: `d-${Date.now()}`,
              studentId: me.id,
              studentName: me.name,
              questionId: q.id,
              attemptId: input.attemptId,
              subjectId: q.subjectId,
              chapterId: q.chapterId,
              text: input.text,
              status: "open",
              replies: [],
              createdAt: new Date().toISOString(),
            }
            db.doubts.unshift(doubt)
            ;(await mockDb()).persist()
            return doubt
          })
        : request<Doubt>("/doubts/", { method: "POST", body: input }),
  },

  videos: {
    list: (filters: { subjectId?: string; chapterId?: string } = {}) =>
      USE_MOCK
        ? mock(async () =>
            (await mockDb()).db.videos.filter(
              (v) => (!filters.subjectId || v.subjectId === filters.subjectId) && (!filters.chapterId || v.chapterId === filters.chapterId)
            )
          )
        : request<Video[]>("/videos/", { query: { subject: filters.subjectId, chapter: filters.chapterId } }),

    get: (id: string) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).db.videos.find((v) => v.id === id) ?? notFound("ভিডিও"))
        : request<Video>(`/videos/${id}/`),
  },
}
