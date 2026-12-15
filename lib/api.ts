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
import type { AuthSession, Batch, ChangePasswordInput, LoginInput, NotificationPrefs, ProfileUpdateInput, RegisterInput, Role, User } from "@/types/user"
import type { Chapter, ChapterProgress, Level, Subject, SubjectProgress, Topic, TopicProgress } from "@/types/syllabus"
import type { Attempt, AttemptAnswer, AttemptResult, AttemptSummary, ChapterTestKind, Exam, ExamWithStatus, SubmitAnswersInput } from "@/types/exam"
import type { ExamInput, ExamReport, InboxDoubt, QuestionFilters, QuestionInput, StudentPerformance, TeacherDashboard, TeacherExam } from "@/types/teacher"
import type { ExamQuestion, Question } from "@/types/question"
import type { Leaderboard, LeaderboardPeriod } from "@/types/leaderboard"
import type { Notification } from "@/types/notification"
import type { ChatRoom, Message } from "@/types/chat"
import type { CreateDoubtInput, Doubt, DoubtWithContext } from "@/types/doubt"
import { parseYoutubeId, type Video, type VideoInput } from "@/types/video"
import type { ContactInput, PublicContent } from "@/types/site"
import type { Mistake, ProgressReport } from "@/types/progress"
import type {
  AdminDashboard,
  AdminReports,
  AdminUser,
  BatchInput,
  BatchWithPeople,
  ModerationAction,
  ModerationItem,
  ModerationLogEntry,
  Notice,
  NoticeInput,
  ReportRange,
  SiteSettings,
  SyllabusEdit,
  UserInput,
} from "@/types/admin"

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
    /** Whole syllabus (both levels) for cascading selects and name lookups. */
    tree: () =>
      USE_MOCK
        ? mock(async () => {
            const { db } = await mockDb()
            return { subjects: db.subjects, chapters: db.chapters, topics: db.topics }
          })
        : request<{ subjects: Subject[]; chapters: Chapter[]; topics: Topic[] }>("/syllabus/tree/"),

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
              // Drafts are the teacher's work in progress; students never see them.
              .filter((e) => e.state !== "draft")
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
            const m = await mockDb()
            const uid = currentUserId()
            const p = m.progressFor(uid)
            const weakTopics = p.report.topics
              .filter((t) => t.accuracy !== null && t.accuracy < 0.6 && t.answered >= 2)
              .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))
              .slice(0, 3)
              .map((t) => {
                const topic = m.db.topics.find((x) => x.id === t.id) as Topic
                const chapter = m.db.chapters.find((c) => c.id === topic.chapterId) as Chapter
                return { topicId: t.id, accuracy: t.accuracy as number, attempted: t.answered, topic, chapter }
              })
            // Last chapter = the chapter of the most recent attempt.
            const latest = m.db.attempts.filter((a) => a.userId === uid).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]
            const lastQ = latest ? m.db.questions.find((q) => q.id === latest.answers[0]?.questionId) : undefined
            const ch = lastQ ? (m.db.chapters.find((c) => c.id === lastQ.chapterId) ?? null) : null
            const subject = ch ? m.db.subjects.find((s) => s.id === ch.subjectId) : undefined
            return {
              accuracy: p.report.overall.accuracy ?? 0,
              rank: 23,
              streakDays: 5,
              testsTaken: p.report.overall.testsTaken,
              subjects: p.subjectProgress,
              weakTopics,
              lastChapter: ch && subject ? { ...ch, subject } : null,
            }
          })
        : request<StudentOverview>("/progress/overview/"),

    /** Full drill-down report for the progress page. */
    report: () =>
      USE_MOCK
        ? mock(async () => (await mockDb()).progressFor(currentUserId()).report)
        : request<ProgressReport>("/progress/report/"),

    chapters: (subjectId?: string) =>
      USE_MOCK
        ? mock(async () =>
            (await mockDb()).progressFor(currentUserId()).chapterProgress.filter((p) => !subjectId || p.chapterId.startsWith(`${subjectId}-`))
          )
        : request<ChapterProgress[]>("/progress/chapters/", { query: { subject: subjectId } }),

    topics: (chapterId: string) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).progressFor(currentUserId()).topicProgress.filter((t) => t.topicId.startsWith(`${chapterId}-`)))
        : request<TopicProgress[]>("/progress/topics/", { query: { chapter: chapterId } }),
  },

  mistakes: {
    list: () => (USE_MOCK ? mock(async () => (await mockDb()).mistakesFor(currentUserId())) : request<Mistake[]>("/mistakes/")),

    /** "শিখে ফেলেছি": hide from the notebook. */
    markLearned: (questionId: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            if (!m.db.learned.includes(questionId)) m.db.learned.push(questionId)
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>(`/mistakes/${questionId}/learned/`, { method: "POST" }),

    /** Practice exam from the given mistakes ("শুধু ভুলগুলো আবার দাও"). */
    practice: (questionIds: string[]) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            if (!questionIds.length) throw new ApiError("অনুশীলনের জন্য কোনো ভুল প্রশ্ন নেই।", 400)
            const e = m.findExam(m.mistakesExamId(questionIds.slice(0, 40))) ?? notFound("প্রশ্ন")
            return withStatus(m, e)
          })
        : request<ExamWithStatus>("/mistakes/practice/", { method: "POST", body: { questionIds } }),
  },

  batches: {
    /** Batches the signed-in user belongs to. */
    mine: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user
            return m.db.batches.filter((b) => me?.batchIds.includes(b.id))
          })
        : request<Batch[]>("/batches/mine/"),
  },

  leaderboard: {
    get: (period: LeaderboardPeriod, filters: { batchId?: string; subjectId?: string } = {}) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const lb = m.buildLeaderboard(period, `${filters.batchId ?? ""}|${filters.subjectId ?? ""}`)
            const me = authStore.get()?.user
            // Respect "show my name on leaderboard" for the signed-in student's own row.
            if (lb.me && me && !m.db.users.find((u) => u.id === me.id)?.showOnLeaderboard) lb.me = { ...lb.me, name: "তুমি (নাম লুকানো)" }
            return lb
          })
        : request<Leaderboard>("/leaderboard/", { query: { period, batch: filters.batchId, subject: filters.subjectId } }),
  },

  notifications: {
    /** Students and teachers each get their own feed. */
    list: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const own = me.role === "teacher" ? m.db.teacherNotifications : m.db.notifications
            // Sent notices for the user's batches join the feed. Fresh user record, so admin enrollment changes count.
            const fresh = m.db.users.find((u) => u.id === me.id) ?? me
            return [...own, ...m.noticeNotifications(m.db, fresh)].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          })
        : request<Notification[]>("/notifications/"),

    markAllRead: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const list = authStore.get()?.user.role === "teacher" ? m.db.teacherNotifications : m.db.notifications
            list.forEach((n) => (n.read = true))
            m.db.notices.forEach((n) => !m.db.readNoticeIds.includes(n.id) && m.db.readNoticeIds.push(n.id))
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>("/notifications/read-all/", { method: "POST" }),

    markRead: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const n = [...m.db.notifications, ...m.db.teacherNotifications].find((x) => x.id === id)
            if (n) n.read = true
            if (id.startsWith("notice-") && !m.db.readNoticeIds.includes(id)) m.db.readNoticeIds.push(id)
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>(`/notifications/${id}/read/`, { method: "POST" }),
  },

  chat: {
    /** Rooms for the user's batches. `locked` is true while a live exam for that batch is running. */
    rooms: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const muted = m.db.users.find((u) => u.id === me.id)?.mutedUntil
            const mutedUntil = muted && new Date(muted).getTime() > Date.now() ? muted : undefined
            return m.db.chatRooms
              .filter((r) => me.batchIds.includes(r.batchId))
              .map((r) => ({
                ...r,
                mutedUntil,
                locked: m.db.exams.some((e) => e.type === "live" && e.batchId === r.batchId && m.examStatus(e) === "live"),
                lastMessageAt: m.db.messages.filter((x) => x.roomId === r.id).at(-1)?.createdAt,
              }))
          })
        : request<ChatRoom[]>("/chat/rooms/"),

    messages: (roomId: string, after?: string) =>
      USE_MOCK
        ? mock(async () => (await mockDb()).db.messages.filter((m) => m.roomId === roomId && (!after || m.createdAt > after)))
        : request<Message[]>(`/chat/rooms/${roomId}/messages/`, { query: { after } }),

    send: (roomId: string, input: { text: string; imageUrl?: string }) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const room = (await api.chat.rooms()).find((r) => r.id === roomId)
            if (room?.locked) throw new ApiError("লাইভ পরীক্ষা চলছে — চ্যাট বন্ধ।", 423)
            const mutedUntil = m.db.users.find((u) => u.id === me.id)?.mutedUntil
            if (mutedUntil && new Date(mutedUntil).getTime() > Date.now()) throw new ApiError("মডারেটর তোমাকে কিছু সময়ের জন্য চ্যাটে মিউট করেছে।", 403)
            const msg: Message = {
              id: `m-${Date.now()}`,
              roomId,
              senderId: me.id,
              senderName: me.name,
              senderRole: me.role,
              text: input.text,
              imageUrl: input.imageUrl,
              createdAt: new Date().toISOString(),
            }
            m.db.messages.push(msg)
            m.persist()
            return msg
          })
        : request<Message>(`/chat/rooms/${roomId}/messages/`, { method: "POST", body: input }),

    report: (messageId: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const msg = m.db.messages.find((x) => x.id === messageId)
            if (msg) msg.reported = true
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>(`/chat/messages/${messageId}/report/`, { method: "POST" }),
  },

  doubts: {
    list: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const uid = currentUserId()
            return m.db.doubts.filter((d) => d.studentId === uid).map((d) => withDoubtContext(m, d))
          })
        : request<DoubtWithContext[]>("/doubts/"),

    get: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            return withDoubtContext(m, m.db.doubts.find((d) => d.id === id) ?? notFound("সন্দেহ"))
          })
        : request<DoubtWithContext>(`/doubts/${id}/`),

    create: (input: CreateDoubtInput) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const q = m.db.questions.find((x) => x.id === input.questionId) ?? notFound("প্রশ্ন")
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
            m.db.doubts.unshift(doubt)
            m.persist()
            return doubt
          })
        : request<Doubt>("/doubts/", { method: "POST", body: input }),

    /** Add a message to a doubt thread (student follow-up or teacher answer). */
    reply: (id: string, text: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const d = m.db.doubts.find((x) => x.id === id) ?? notFound("সন্দেহ")
            d.replies.push({ id: `dr-${Date.now()}`, authorId: me.id, authorName: me.name, authorRole: me.role, text, createdAt: new Date().toISOString() })
            if (me.role === "teacher") d.status = "answered"
            else if (d.status === "resolved") d.status = "open"
            m.persist()
            return withDoubtContext(m, d)
          })
        : request<DoubtWithContext>(`/doubts/${id}/replies/`, { method: "POST", body: { text } }),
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

    setWatched: (id: string, watched: boolean) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const v = m.db.videos.find((x) => x.id === id) ?? notFound("ভিডিও")
            v.watched = watched
            m.persist()
            return v
          })
        : request<Video>(`/videos/${id}/watched/`, { method: "POST", body: { watched } }),
  },

  profile: {
    update: (input: ProfileUpdateInput) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const session = authStore.get() ?? notFound("ব্যবহারকারী")
            const user: User = { ...session.user, ...input }
            m.db.userEdits[user.id] = { ...m.db.userEdits[user.id], ...input }
            const idx = m.db.users.findIndex((u) => u.id === user.id)
            if (idx >= 0) m.db.users[idx] = { ...m.db.users[idx], ...input }
            m.persist()
            authStore.set({ ...session, user })
            return user
          })
        : request<User>("/auth/me/", { method: "PATCH", body: input }).then((user) => {
            const s = authStore.get()
            if (s) authStore.set({ ...s, user })
            return user
          }),

    changePassword: (input: ChangePasswordInput) =>
      USE_MOCK
        ? mock(() => {
            if (input.current.length < 6) throw new ApiError("বর্তমান পাসওয়ার্ড সঠিক নয়।", 400)
            if (input.current === input.next) throw new ApiError("নতুন পাসওয়ার্ড আগেরটার থেকে আলাদা হতে হবে।", 400)
            return { ok: true }
          })
        : request<{ ok: boolean }>("/auth/password/", { method: "POST", body: input }),

    prefs: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            return m.db.prefs[currentUserId()] ?? m.DEFAULT_PREFS
          })
        : request<NotificationPrefs>("/auth/me/notification-prefs/"),

    updatePrefs: (prefs: NotificationPrefs) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            m.db.prefs[currentUserId()] = prefs
            m.persist()
            return prefs
          })
        : request<NotificationPrefs>("/auth/me/notification-prefs/", { method: "PUT", body: prefs }),
  },

  /* ================================================================ */
  /* Teacher panel (Phase 4)                                          */
  /* ================================================================ */
  questions: {
    list: (f: QuestionFilters = {}) =>
      USE_MOCK
        ? mock(async () => {
            const { db } = await mockDb()
            const q = f.search?.trim().toLowerCase()
            return db.questions
              .filter(
                (x) =>
                  (!f.level || x.level === f.level) &&
                  (!f.subjectId || x.subjectId === f.subjectId) &&
                  (!f.chapterId || x.chapterId === f.chapterId) &&
                  (!f.topicId || x.topicId === f.topicId) &&
                  (!f.source || x.source.type === f.source) &&
                  (!f.difficulty || x.difficulty === f.difficulty) &&
                  (!q || x.text.toLowerCase().includes(q) || x.options.some((o) => o.text.toLowerCase().includes(q)))
              )
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id, undefined, { numeric: true }))
          })
        : request<Question[]>("/questions/", { query: f }),

    get: (id: string) =>
      USE_MOCK ? mock(async () => (await mockDb()).db.questions.find((q) => q.id === id) ?? notFound("প্রশ্ন")) : request<Question>(`/questions/${id}/`),

    create: (input: QuestionInput) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const q: Question = { ...input, id: `q-t${Date.now()}`, createdAt: new Date().toISOString() }
            m.db.questions.unshift(q)
            m.persist()
            return q
          })
        : request<Question>("/questions/", { method: "POST", body: input }),

    update: (id: string, input: QuestionInput) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const i = m.db.questions.findIndex((q) => q.id === id)
            if (i < 0) notFound("প্রশ্ন")
            m.db.questions[i] = { ...m.db.questions[i], ...input }
            m.persist()
            return m.db.questions[i]
          })
        : request<Question>(`/questions/${id}/`, { method: "PUT", body: input }),

    remove: (ids: string[]) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const keep = m.db.questions.filter((q) => !ids.includes(q.id))
            m.db.questions.splice(0, m.db.questions.length, ...keep)
            m.persist()
            return { removed: ids.length }
          })
        : request<{ removed: number }>("/questions/bulk-delete/", { method: "POST", body: { ids } }),

    importMany: (inputs: QuestionInput[]) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const now = Date.now()
            const created = inputs.map((input, i): Question => ({ ...input, id: `q-i${now}-${i}`, createdAt: new Date(now).toISOString() }))
            m.db.questions.unshift(...created)
            m.persist()
            return { imported: created.length }
          })
        : request<{ imported: number }>("/questions/import/", { method: "POST", body: { questions: inputs } }),
  },

  teacher: {
    dashboard: () =>
      USE_MOCK
        ? mock(async (): Promise<TeacherDashboard> => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const exams = teacherExams(m, me)
            const ended = exams
              .filter((e) => e.status === "ended" && e.participants > 0)
              .sort((a, b) => (b.end ?? "").localeCompare(a.end ?? ""))[0]
            const lastAttempts = ended ? m.db.attempts.filter((a) => a.examId === ended.id) : []
            const students = new Set(m.db.batches.filter((b) => me.batchIds.includes(b.id)).flatMap((b) => b.studentIds))
            return {
              pendingDoubts: m.db.doubts.filter((d) => d.status === "open" && students.has(d.studentId)).length,
              upcomingExams: exams
                .filter((e) => e.type === "live" && e.status !== "ended" && e.state !== "draft")
                .sort((a, b) => (a.start ?? "").localeCompare(b.start ?? ""))
                .slice(0, 4),
              lastExam: ended
                ? {
                    exam: ended,
                    participants: lastAttempts.length,
                    avgPercent: lastAttempts.reduce((s, a) => s + (a.totalMarks ? a.score / a.totalMarks : 0), 0) / Math.max(1, lastAttempts.length),
                  }
                : null,
              questionCount: m.db.questions.length,
              studentCount: students.size,
            }
          })
        : request<TeacherDashboard>("/teacher/dashboard/"),

    exams: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            return teacherExams(m, authStore.get()?.user ?? notFound("ব্যবহারকারী"))
          })
        : request<TeacherExam[]>("/teacher/exams/"),

    /** One exam for editing, with its question list filled in. */
    exam: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const e = m.db.exams.find((x) => x.id === id) ?? notFound("পরীক্ষা")
            return { ...e, questionIds: e.questionIds ?? m.questionsForExam(e).map((q) => q.id) }
          })
        : request<Exam>(`/teacher/exams/${id}/`),

    createExam: (input: ExamInput) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const e: Exam = { ...input, id: `te-${Date.now()}`, questionCount: input.questionIds.length, participants: 0, createdBy: me.id }
            m.db.exams.push(e)
            m.persist()
            return e
          })
        : request<Exam>("/teacher/exams/", { method: "POST", body: input }),

    updateExam: (id: string, input: ExamInput) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const i = m.db.exams.findIndex((e) => e.id === id)
            if (i < 0) notFound("পরীক্ষা")
            const patch: Partial<Exam> = { ...input, questionCount: input.questionIds.length }
            m.db.exams[i] = { ...m.db.exams[i], ...patch }
            if (!id.startsWith("te-")) m.db.examOverrides[id] = { ...m.db.examOverrides[id], ...patch }
            m.persist()
            return m.db.exams[i]
          })
        : request<Exam>(`/teacher/exams/${id}/`, { method: "PUT", body: input }),

    deleteExam: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            m.db.exams.splice(0, m.db.exams.length, ...m.db.exams.filter((e) => e.id !== id))
            if (!m.db.deletedExams.includes(id)) m.db.deletedExams.push(id)
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>(`/teacher/exams/${id}/`, { method: "DELETE" }),

    report: (id: string) =>
      USE_MOCK
        ? mock(async (): Promise<ExamReport> => {
            const m = await mockDb()
            const exam = m.findExam(id) ?? notFound("পরীক্ষা")
            const attempts = m.db.attempts.filter((a) => a.examId === id)
            const qs = m.questionsForExam(exam)
            const pct = (a: Attempt) => (a.totalMarks ? Math.max(0, a.score) / a.totalMarks : 0)
            const distribution = Array.from({ length: 10 }, (_, band) => ({
              band,
              count: attempts.filter((a) => Math.min(9, Math.floor(pct(a) * 10)) === band).length,
            }))
            const questions = qs
              .map((q, index) => {
                const ans = attempts.map((a) => a.answers.find((x) => x.questionId === q.id)).filter((x): x is AttemptAnswer => !!x)
                const answered = ans.filter((x) => x.choice !== null).length
                return { question: q, index, answered, skipped: ans.length - answered, correctRate: ans.length ? ans.filter((x) => x.isCorrect).length / ans.length : 0 }
              })
              .sort((a, b) => a.correctRate - b.correctRate)
            const scores = attempts.map((a) => a.score)
            return {
              exam,
              batchName: m.db.batches.find((b) => b.id === exam.batchId)?.name,
              participants: attempts.length,
              avgScore: scores.reduce((s, x) => s + x, 0) / Math.max(1, scores.length),
              avgPercent: attempts.reduce((s, a) => s + pct(a), 0) / Math.max(1, attempts.length),
              highest: scores.length ? Math.max(...scores) : 0,
              lowest: scores.length ? Math.min(...scores) : 0,
              avgTimeSec: Math.round(attempts.reduce((s, a) => s + a.timeTakenSec, 0) / Math.max(1, attempts.length)),
              distribution,
              questions,
              students: attempts
                .sort((a, b) => b.score - a.score || a.timeTakenSec - b.timeTakenSec)
                .map((attempt) => {
                  const u = m.db.users.find((x) => x.id === attempt.userId)
                  return { attempt, student: { id: attempt.userId, name: u?.name ?? "শিক্ষার্থী", institution: u?.institution } }
                }),
            }
          })
        : request<ExamReport>(`/teacher/exams/${id}/report/`),

    student: (id: string) =>
      USE_MOCK
        ? mock(async (): Promise<StudentPerformance> => {
            const m = await mockDb()
            const student = m.db.users.find((u) => u.id === id && u.role === "student") ?? notFound("শিক্ষার্থী")
            return {
              student,
              batchNames: m.db.batches.filter((b) => b.studentIds.includes(id)).map((b) => b.name),
              report: m.progressFor(id).report,
              attempts: m.db.attempts
                .filter((a) => a.userId === id)
                .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
                .map((full): AttemptSummary => {
                  const { answers, ...a } = full
                  void answers
                  const e = m.findExam(a.examId)
                  return {
                    ...a,
                    exam: { id: a.examId, title: e?.title ?? "মুছে ফেলা পরীক্ষা", type: e?.type ?? "practice", level: e?.level ?? "ssc", subjectId: e?.subjectId ?? "", chapterIds: e?.chapterIds ?? [] },
                  }
                }),
            }
          })
        : request<StudentPerformance>(`/teacher/students/${id}/`),

    /** Doubts from the teacher's batches. */
    doubts: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const students = new Set(m.db.batches.filter((b) => me.batchIds.includes(b.id)).flatMap((b) => b.studentIds))
            return m.db.doubts
              .filter((d) => students.has(d.studentId))
              .map((d): InboxDoubt => ({ ...withDoubtContext(m, d), studentInstitution: m.db.users.find((u) => u.id === d.studentId)?.institution }))
          })
        : request<InboxDoubt[]>("/teacher/doubts/"),

    resolveDoubt: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const d = m.db.doubts.find((x) => x.id === id) ?? notFound("সন্দেহ")
            d.status = "resolved"
            m.persist()
            return withDoubtContext(m, d)
          })
        : request<DoubtWithContext>(`/teacher/doubts/${id}/resolve/`, { method: "POST" }),

    videos: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            return m.db.videos.filter((v) => v.teacherId === me.id || v.batchIds.some((b) => me.batchIds.includes(b)))
          })
        : request<Video[]>("/teacher/videos/"),

    saveVideo: (input: VideoInput, id?: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const youtubeId = parseYoutubeId(input.youtubeUrl)
            if (!youtubeId) throw new ApiError("সঠিক YouTube লিংক দাও।", 400)
            const fields = {
              title: input.title,
              youtubeId,
              subjectId: input.subjectId,
              chapterId: input.chapterId,
              batchIds: input.batchIds,
              notes: input.notes,
              durationSec: Math.round(input.durationMin * 60),
            }
            if (id) {
              const i = m.db.videos.findIndex((v) => v.id === id)
              if (i < 0) notFound("ভিডিও")
              m.db.videos[i] = { ...m.db.videos[i], ...fields }
              m.persist()
              return m.db.videos[i]
            }
            const v: Video = { ...fields, id: `v-t${Date.now()}`, teacherId: me.id, teacherName: me.name, createdAt: new Date().toISOString() }
            m.db.videos.unshift(v)
            m.persist()
            return v
          })
        : id
          ? request<Video>(`/teacher/videos/${id}/`, { method: "PUT", body: input })
          : request<Video>("/teacher/videos/", { method: "POST", body: input }),

    deleteVideo: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            m.db.videos.splice(0, m.db.videos.length, ...m.db.videos.filter((v) => v.id !== id))
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>(`/teacher/videos/${id}/`, { method: "DELETE" }),
  },

  /** Notices (page 39): admins send to everyone or any batch; teachers only to their own batches. */
  notices: {
    list: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const list = me.role === "admin" ? m.db.notices : m.db.notices.filter((n) => n.authorId === me.id || m.noticeReaches(n, me))
            return [...list].sort((a, b) => b.sendAt.localeCompare(a.sendAt))
          })
        : request<Notice[]>("/notices/"),

    create: (input: NoticeInput) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            if (me.role === "student") throw new ApiError("এই কাজের অনুমতি নেই।", 403)
            if (me.role === "teacher" && (input.audience.kind === "all" || input.audience.batchIds.some((b) => !me.batchIds.includes(b))))
              throw new ApiError("শুধু নিজের ব্যাচে নোটিশ পাঠানো যায়।", 403)
            const now = new Date().toISOString()
            const n: Notice = {
              id: `notice-${Date.now()}`,
              title: input.title,
              body: input.body,
              audience: input.audience,
              sendAt: input.sendAt && input.sendAt > now ? input.sendAt : now,
              authorId: me.id,
              authorName: me.name,
              authorRole: me.role,
              createdAt: now,
            }
            m.db.notices.push(n)
            m.persist()
            return n
          })
        : request<Notice>("/notices/", { method: "POST", body: input }),

    remove: (id: string) =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            const me = authStore.get()?.user ?? notFound("ব্যবহারকারী")
            const n = m.db.notices.find((x) => x.id === id) ?? notFound("নোটিশ")
            if (me.role !== "admin" && n.authorId !== me.id) throw new ApiError("শুধু নিজের নোটিশ মুছে ফেলা যায়।", 403)
            m.db.notices.splice(m.db.notices.indexOf(n), 1)
            m.persist()
            return { ok: true }
          })
        : request<{ ok: boolean }>(`/notices/${id}/`, { method: "DELETE" }),
  },

  /** Admin panel (pages 35–42). */
  admin: {
    dashboard: () => (USE_MOCK ? mock(async () => { const m = await mockDb(); return m.adminDashboard(m.db) }) : request<AdminDashboard>("/admin/dashboard/")),

    users: () =>
      USE_MOCK
        ? mock(async (): Promise<AdminUser[]> => {
            const m = await mockDb()
            return m.db.users
              .filter((u) => u.role !== "admin")
              .map((u) => ({ ...u, batchNames: m.db.batches.filter((b) => u.batchIds.includes(b.id)).map((b) => b.name) }))
          })
        : request<AdminUser[]>("/admin/users/"),

    saveUser: (input: UserInput, id?: string) =>
      USE_MOCK
        ? mock(() => mutate((m) => m.saveUser(m.db, input, id)))
        : request<User>(id ? `/admin/users/${id}/` : "/admin/users/", { method: id ? "PATCH" : "POST", body: input }),

    setBlocked: (id: string, blocked: boolean) =>
      USE_MOCK
        ? mock(() => mutate((m) => m.setBlocked(m.db, id, blocked)))
        : request<User>(`/admin/users/${id}/`, { method: "PATCH", body: { blocked } }),

    /** Sends the user a password-reset SMS. Mock: nothing is sent. */
    resetPassword: (id: string) =>
      USE_MOCK ? mock(() => ({ ok: true, id })) : request<{ ok: boolean }>(`/admin/users/${id}/reset-password/`, { method: "POST" }),

    batches: () =>
      USE_MOCK
        ? mock(async (): Promise<BatchWithPeople[]> => {
            const m = await mockDb()
            return m.db.batches.map((b) => ({ ...b, teacherNames: m.db.users.filter((u) => b.teacherIds.includes(u.id)).map((u) => u.name) }))
          })
        : request<BatchWithPeople[]>("/admin/batches/"),

    saveBatch: (input: BatchInput, id?: string) =>
      USE_MOCK
        ? mock(() => mutate((m) => m.saveBatch(m.db, input, id)))
        : request<Batch>(id ? `/admin/batches/${id}/` : "/admin/batches/", { method: id ? "PATCH" : "POST", body: input }),

    deleteBatch: (id: string) =>
      USE_MOCK
        ? mock(() => mutate((m) => (m.deleteBatch(m.db, id), { ok: true })))
        : request<{ ok: boolean }>(`/admin/batches/${id}/`, { method: "DELETE" }),

    setEnrollment: (batchId: string, teacherIds: string[], studentIds: string[]) =>
      USE_MOCK
        ? mock(() => mutate((m) => m.setEnrollment(m.db, batchId, teacherIds, studentIds)))
        : request<Batch>(`/admin/batches/${batchId}/enrollment/`, { method: "PUT", body: { teacherIds, studentIds } }),

    editSyllabus: (edit: SyllabusEdit) =>
      USE_MOCK
        ? mock(() => mutate((m) => (m.editSyllabus(m.db, edit), { ok: true })))
        : request<{ ok: boolean }>("/admin/syllabus/", { method: "POST", body: edit }),

    reports: (range: ReportRange) =>
      USE_MOCK ? mock(async () => { const m = await mockDb(); return m.adminReports(m.db, range) }) : request<AdminReports>("/admin/reports/", { query: range }),

    moderation: () =>
      USE_MOCK
        ? mock(async () => {
            const m = await mockDb()
            return { items: m.moderationQueue(m.db), log: m.db.modLog }
          })
        : request<{ items: ModerationItem[]; log: ModerationLogEntry[] }>("/admin/moderation/"),

    moderate: (messageId: string, action: ModerationAction, muteHours?: number) =>
      USE_MOCK
        ? mock(() => mutate((m) => (m.moderate(m.db, messageId, action, muteHours), { ok: true })))
        : request<{ ok: boolean }>(`/admin/moderation/${messageId}/`, { method: "POST", body: { action, muteHours } }),

    settings: () => (USE_MOCK ? mock(async () => (await mockDb()).db.settings) : request<SiteSettings>("/admin/settings/")),

    saveSettings: (s: SiteSettings) =>
      USE_MOCK
        ? mock(() =>
            mutate((m) => {
              m.db.settings = { ...s, updatedAt: new Date().toISOString() }
              return m.db.settings
            })
          )
        : request<SiteSettings>("/admin/settings/", { method: "PUT", body: s }),

    resetSettings: () =>
      USE_MOCK
        ? mock(() =>
            mutate((m) => {
              m.db.settings = m.defaultSettings()
              return m.db.settings
            })
          )
        : request<SiteSettings>("/admin/settings/reset/", { method: "POST" }),
  },
}

/** Run a mock mutation as the admin, turn rule errors into ApiError, and save. */
async function mutate<T>(fn: (m: MockModule) => T): Promise<T> {
  const m = await mockDb()
  if (authStore.get()?.user.role !== "admin") throw new ApiError("এই কাজের অনুমতি নেই।", 403)
  try {
    const out = fn(m)
    m.persist()
    return out
  } catch (e) {
    if (e instanceof m.MockRuleError) throw new ApiError(e.message, 400)
    throw e
  }
}

/** Exams of the teacher's batches (and ones they created), with live participant counts. */
function teacherExams(m: MockModule, me: User): TeacherExam[] {
  return m.db.exams
    .filter((e) => (e.batchId ? me.batchIds.includes(e.batchId) : e.createdBy === me.id))
    .map((e) => ({
      ...withStatus(m, e),
      participants: m.db.attempts.filter((a) => a.examId === e.id).length,
      batchName: m.db.batches.find((b) => b.id === e.batchId)?.name,
    }))
}

function withDoubtContext(m: MockModule, d: Doubt): DoubtWithContext {
  const question = m.db.questions.find((q) => q.id === d.questionId) as Question
  return {
    ...d,
    question,
    subjectName: m.db.subjects.find((s) => s.id === d.subjectId)?.name ?? "",
    chapterName: m.db.chapters.find((c) => c.id === d.chapterId)?.name ?? "",
  }
}
