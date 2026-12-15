/**
 * Admin panel (Phase 5) mock logic. Pure functions over the mock db; lib/api.ts wraps them.
 */
import type { AdminDashboard, AdminReports, BatchInput, ModerationAction, ModerationItem, Notice, ReportRange, SyllabusEdit, UserInput } from "@/types/admin"
import type { Batch, User } from "@/types/user"
import type { Notification } from "@/types/notification"
import { dhakaDayKey, toBnDigits } from "@/lib/bn"
import { DAY } from "./time"
import type { db as Db } from "./index"

type MockDb = typeof Db

/** Thrown as a Bangla message; lib/api.ts turns it into an ApiError. */
export class MockRuleError extends Error {}

const pct = (a: { score: number; totalMarks: number }) => (a.totalMarks ? a.score / a.totalMarks : 0)
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)

/* ------------------------------- Dashboard ------------------------------- */

export function adminDashboard(db: MockDb, now = Date.now()): AdminDashboard {
  const students = db.users.filter((u) => u.role === "student")
  const today = dhakaDayKey(now)
  const active = new Set([
    ...db.attempts.filter((a) => a.submittedAt && dhakaDayKey(a.submittedAt) === today).map((a) => a.userId),
    ...db.messages.filter((m) => m.senderRole === "student" && dhakaDayKey(m.createdAt) === today).map((m) => m.senderId),
  ])
  const days = Array.from({ length: 14 }, (_, i) => dhakaDayKey(now - (13 - i) * DAY))
  const perDay = new Map(days.map((d) => [d, 0]))
  db.attempts.forEach((a) => {
    const d = a.submittedAt && dhakaDayKey(a.submittedAt)
    if (d && perDay.has(d)) perDay.set(d, (perDay.get(d) ?? 0) + 1)
  })
  return {
    students: students.length,
    teachers: db.users.filter((u) => u.role === "teacher").length,
    batches: db.batches.length,
    activeToday: active.size,
    examsThisWeek: db.exams.filter((e) => e.type === "live" && e.start && Math.abs(new Date(e.start).getTime() - now) <= 7 * DAY).length,
    pendingReports: db.messages.filter((m) => m.reported).length,
    attemptsPerDay: days.map((day) => ({ day, count: perDay.get(day) ?? 0 })),
    studentsPerBatch: db.batches.map((b) => ({ batchId: b.id, name: b.name, count: b.studentIds.length })),
  }
}

/* --------------------------------- Users --------------------------------- */

function editUser(db: MockDb, u: User, changes: Partial<User>) {
  Object.assign(u, changes)
  if (!u.id.startsWith("u-new-")) db.userEdits[u.id] = { ...db.userEdits[u.id], ...changes }
}

/** Keep user.batchIds and batch.teacherIds/studentIds in step. */
function syncMembership(db: MockDb, u: User, batchIds: string[]) {
  db.batches.forEach((b) => {
    const key = u.role === "teacher" ? "teacherIds" : "studentIds"
    const has = b[key].includes(u.id)
    if (batchIds.includes(b.id) && !has) b[key] = [...b[key], u.id]
    if (!batchIds.includes(b.id) && has) b[key] = b[key].filter((x) => x !== u.id)
  })
}

export function saveUser(db: MockDb, input: UserInput, id?: string): User {
  const phoneTaken = db.users.some((u) => u.id !== id && u.phone === input.phone && input.phone !== "01XXXXXXXXX")
  if (phoneTaken) throw new MockRuleError("এই মোবাইল নম্বরে আগেই একটি অ্যাকাউন্ট আছে।")
  const fields: Partial<User> = {
    name: input.name,
    phone: input.phone,
    email: input.email || undefined,
    institution: input.institution || undefined,
    batchIds: input.batchIds,
    ...(input.role === "student" ? { level: input.level, examYear: input.examYear } : { subjectIds: input.subjectIds ?? [] }),
  }
  let u = id ? db.users.find((x) => x.id === id) : undefined
  if (id && !u) throw new MockRuleError("ব্যবহারকারী খুঁজে পাওয়া যায়নি।")
  if (u) editUser(db, u, fields)
  else {
    u = { id: `u-new-${Date.now()}`, role: input.role, showOnLeaderboard: input.role === "student", createdAt: new Date().toISOString(), batchIds: [], phone: input.phone, name: input.name, ...fields }
    db.users.push(u)
  }
  syncMembership(db, u, input.batchIds)
  return u
}

export function setBlocked(db: MockDb, id: string, blocked: boolean): User {
  const u = db.users.find((x) => x.id === id)
  if (!u) throw new MockRuleError("ব্যবহারকারী খুঁজে পাওয়া যায়নি।")
  if (u.role === "admin") throw new MockRuleError("অ্যাডমিনকে ব্লক করা যায় না।")
  editUser(db, u, { blocked })
  return u
}

/* -------------------------------- Batches -------------------------------- */

export function saveBatch(db: MockDb, input: BatchInput, id?: string): Batch {
  const code = input.code.trim().toUpperCase()
  if (db.batches.some((b) => b.id !== id && b.code === code)) throw new MockRuleError("এই ব্যাচ কোড আগেই ব্যবহার হয়েছে।")
  if (id) {
    const b = db.batches.find((x) => x.id === id)
    if (!b) throw new MockRuleError("ব্যাচ খুঁজে পাওয়া যায়নি।")
    if (b.level !== input.level && b.studentIds.length) throw new MockRuleError("শিক্ষার্থী থাকা অবস্থায় ব্যাচের স্তর বদলানো যায় না।")
    Object.assign(b, { name: input.name, code, level: input.level })
    return b
  }
  const b: Batch = { id: `b-${Date.now()}`, name: input.name, code, level: input.level, teacherIds: [], studentIds: [], createdAt: new Date().toISOString() }
  db.batches.push(b)
  return b
}

export function deleteBatch(db: MockDb, id: string) {
  const b = db.batches.find((x) => x.id === id)
  if (!b) return
  if (b.studentIds.length) throw new MockRuleError("ব্যাচে শিক্ষার্থী আছে। আগে তাদের অন্য ব্যাচে সরাও।")
  if (db.exams.some((e) => e.batchId === id)) throw new MockRuleError("এই ব্যাচের পরীক্ষা আছে, তাই মুছে ফেলা যাবে না।")
  b.teacherIds.forEach((tid) => {
    const t = db.users.find((u) => u.id === tid)
    if (t) editUser(db, t, { batchIds: t.batchIds.filter((x) => x !== id) })
  })
  db.batches.splice(db.batches.indexOf(b), 1)
}

export function setEnrollment(db: MockDb, batchId: string, teacherIds: string[], studentIds: string[]): Batch {
  const b = db.batches.find((x) => x.id === batchId)
  if (!b) throw new MockRuleError("ব্যাচ খুঁজে পাওয়া যায়নি।")
  const wrongLevel = studentIds.map((id) => db.users.find((u) => u.id === id)).find((u) => u?.level && u.level !== b.level)
  if (wrongLevel) throw new MockRuleError(`${wrongLevel.name} অন্য স্তরের শিক্ষার্থী।`)
  const apply = (ids: string[], role: User["role"]) =>
    db.users
      .filter((u) => u.role === role)
      .forEach((u) => {
        const inBatch = u.batchIds.includes(batchId)
        if (ids.includes(u.id) && !inBatch) editUser(db, u, { batchIds: [...u.batchIds, batchId] })
        if (!ids.includes(u.id) && inBatch) editUser(db, u, { batchIds: u.batchIds.filter((x) => x !== batchId) })
      })
  apply(teacherIds, "teacher")
  apply(studentIds, "student")
  b.teacherIds = teacherIds
  b.studentIds = studentIds
  return b
}

/* -------------------------------- Syllabus ------------------------------- */

function swap<T>(arr: T[], a: T, b: T) {
  const i = arr.indexOf(a)
  const j = arr.indexOf(b)
  if (i >= 0 && j >= 0) [arr[i], arr[j]] = [arr[j], arr[i]]
}

export function editSyllabus(db: MockDb, e: SyllabusEdit) {
  const name = "name" in e ? e.name.trim() : ""
  if ("name" in e && !name) throw new MockRuleError("নাম খালি রাখা যাবে না।")
  const stamp = Date.now()

  if (e.op === "add") {
    if (e.kind === "subject") {
      if (e.parentId !== "ssc" && e.parentId !== "hsc") throw new MockRuleError("স্তর ঠিক নেই।")
      db.subjects.push({ id: `${e.parentId}-s${stamp}`, level: e.parentId, name, icon: "book", chapterCount: 0 })
    } else if (e.kind === "chapter") {
      const s = db.subjects.find((x) => x.id === e.parentId)
      if (!s) throw new MockRuleError("বিষয় খুঁজে পাওয়া যায়নি।")
      const number = Math.max(0, ...db.chapters.filter((c) => c.subjectId === s.id).map((c) => c.number)) + 1
      db.chapters.push({ id: `${s.id}-c${stamp}`, subjectId: s.id, number, name, topicCount: 0 })
      s.chapterCount += 1
    } else {
      const c = db.chapters.find((x) => x.id === e.parentId)
      if (!c) throw new MockRuleError("অধ্যায় খুঁজে পাওয়া যায়নি।")
      db.topics.push({ id: `${c.id}-t${stamp}`, chapterId: c.id, name })
      c.topicCount += 1
    }
    return
  }

  const list = e.kind === "subject" ? db.subjects : e.kind === "chapter" ? db.chapters : db.topics
  const node = (list as { id: string; name: string; chapterId?: string; subjectId?: string }[]).find((x) => x.id === e.id)
  if (!node) throw new MockRuleError("খুঁজে পাওয়া যায়নি।")

  if (e.op === "rename") {
    node.name = name
    return
  }

  if (e.op === "move") {
    if (e.kind === "subject") {
      const s = db.subjects.find((x) => x.id === e.id)!
      const sibs = db.subjects.filter((x) => x.level === s.level)
      const other = sibs[sibs.indexOf(s) + e.dir]
      if (other) swap(db.subjects, s, other)
    } else if (e.kind === "chapter") {
      const c = db.chapters.find((x) => x.id === e.id)!
      const sibs = db.chapters.filter((x) => x.subjectId === c.subjectId).sort((a, b) => a.number - b.number)
      const other = sibs[sibs.indexOf(c) + e.dir]
      if (other) [c.number, other.number] = [other.number, c.number]
    } else {
      const t = db.topics.find((x) => x.id === e.id)!
      const sibs = db.topics.filter((x) => x.chapterId === t.chapterId)
      const other = sibs[sibs.indexOf(t) + e.dir]
      if (other) swap(db.topics, t, other)
    }
    return
  }

  // Delete, with its children. Refused while questions or exams still point at it.
  const chapterIds =
    e.kind === "subject" ? db.chapters.filter((c) => c.subjectId === e.id).map((c) => c.id) : e.kind === "chapter" ? [e.id] : []
  const topicIds = e.kind === "topic" ? [e.id] : db.topics.filter((t) => chapterIds.includes(t.chapterId)).map((t) => t.id)
  const usedBy = db.questions.filter((q) => q.subjectId === e.id || chapterIds.includes(q.chapterId) || topicIds.includes(q.topicId)).length
  if (usedBy) throw new MockRuleError(`এখানে ${toBnDigits(usedBy)}টি প্রশ্ন আছে। আগে প্রশ্নগুলো সরাও বা অন্য টপিকে নাও।`)
  if (db.exams.some((x) => x.subjectId === e.id || x.chapterIds.some((c) => chapterIds.includes(c)))) throw new MockRuleError("এর উপর পরীক্ষা তৈরি করা আছে, তাই মুছে ফেলা যাবে না।")
  const drop = <T extends { id: string }>(arr: T[], ids: string[]) => {
    for (let i = arr.length - 1; i >= 0; i--) if (ids.includes(arr[i].id)) arr.splice(i, 1)
  }
  drop(db.topics, topicIds)
  if (e.kind === "topic") {
    const c = db.chapters.find((x) => x.id === node.chapterId)
    if (c) c.topicCount = Math.max(0, c.topicCount - 1)
    return
  }
  drop(db.chapters, chapterIds)
  if (e.kind === "chapter") {
    const s = db.subjects.find((x) => x.id === node.subjectId)
    if (s) {
      s.chapterCount = Math.max(0, s.chapterCount - 1)
      // Renumber what is left so chapters stay 1..n.
      db.chapters
        .filter((c) => c.subjectId === s.id)
        .sort((a, b) => a.number - b.number)
        .forEach((c, i) => (c.number = i + 1))
    }
    return
  }
  drop(db.subjects, [e.id])
}

/* -------------------------------- Notices -------------------------------- */

export function noticeReaches(n: Notice, u: Pick<User, "batchIds">) {
  return n.audience.kind === "all" || n.audience.batchIds.some((b) => u.batchIds.includes(b))
}

/** Sent notices for a student's or teacher's notification feed. */
export function noticeNotifications(db: MockDb, u: User, now = Date.now()): Notification[] {
  return db.notices
    .filter((n) => new Date(n.sendAt).getTime() <= now && noticeReaches(n, u))
    .map((n) => ({ id: n.id, type: "notice" as const, title: n.title, body: n.body, href: "/notifications", createdAt: n.sendAt, read: db.readNoticeIds.includes(n.id) }))
}

/* -------------------------------- Reports -------------------------------- */

export function adminReports(db: MockDb, range: ReportRange): AdminReports {
  const from = new Date(`${range.from}T00:00:00+06:00`).getTime()
  const to = new Date(`${range.to}T23:59:59+06:00`).getTime()
  const inRange = db.attempts.filter((a) => {
    const t = a.submittedAt ? new Date(a.submittedAt).getTime() : NaN
    return t >= from && t <= to
  })
  const examOf = (id: string) => db.exams.find((e) => e.id === id)
  const subjectOf = (a: (typeof inRange)[number]) => {
    const e = examOf(a.examId)
    if (e) return e.subjectId
    const q = db.questions.find((x) => x.id === a.answers[0]?.questionId)
    return q?.subjectId
  }

  const batches = db.batches.map((b) => {
    const list = inRange.filter((a) => b.studentIds.includes(a.userId))
    return {
      batchId: b.id,
      name: b.name,
      students: b.studentIds.length,
      participants: new Set(list.map((a) => a.userId)).size,
      attempts: list.length,
      avgPercent: avg(list.map(pct)),
    }
  })

  const subjects = db.subjects
    .map((s) => {
      const list = inRange.filter((a) => subjectOf(a) === s.id)
      return { subjectId: s.id, name: s.name, level: s.level, attempts: list.length, avgPercent: avg(list.map(pct)) }
    })
    .filter((s) => s.attempts > 0)
    .sort((a, b) => (a.avgPercent ?? 0) - (b.avgPercent ?? 0))

  const dayCount = Math.min(366, Math.max(1, Math.round((to - from) / DAY)))
  const participation = Array.from({ length: dayCount }, (_, i) => {
    const day = dhakaDayKey(from + i * DAY + 12 * 3_600_000)
    const list = inRange.filter((a) => a.submittedAt && dhakaDayKey(a.submittedAt) === day)
    return { day, attempts: list.length, students: new Set(list.map((a) => a.userId)).size }
  })

  return { range, students: new Set(inRange.map((a) => a.userId)).size, batches, subjects, participation }
}

/* ------------------------------- Moderation ------------------------------ */

export function moderationQueue(db: MockDb): ModerationItem[] {
  return db.messages
    .filter((m) => m.reported)
    .map((m) => {
      const room = db.messages.filter((x) => x.roomId === m.roomId)
      const i = room.indexOf(m)
      const sender = db.users.find((u) => u.id === m.senderId)
      return {
        message: m,
        roomName: db.chatRooms.find((r) => r.id === m.roomId)?.name ?? "",
        context: room.slice(Math.max(0, i - 2), i + 2),
        senderMutedUntil: sender?.mutedUntil && new Date(sender.mutedUntil).getTime() > Date.now() ? sender.mutedUntil : undefined,
      }
    })
    .sort((a, b) => a.message.createdAt.localeCompare(b.message.createdAt))
}

export function moderate(db: MockDb, messageId: string, action: ModerationAction, muteHours = 24) {
  const m = db.messages.find((x) => x.id === messageId)
  if (!m) throw new MockRuleError("বার্তাটি আর নেই।")
  if (action === "delete") {
    db.messages.splice(db.messages.indexOf(m), 1)
    db.deletedMessages.push(m.id)
  } else if (action === "dismiss") {
    m.reported = false
  } else {
    const u = db.users.find((x) => x.id === m.senderId)
    if (!u) throw new MockRuleError("ব্যবহারকারী খুঁজে পাওয়া যায়নি।")
    if (u.role !== "student") throw new MockRuleError("শুধু শিক্ষার্থীকে মিউট করা যায়।")
    editUser(db, u, { mutedUntil: new Date(Date.now() + muteHours * 3_600_000).toISOString() })
    m.reported = false
  }
  db.modLog.unshift({ id: `ml-${Date.now()}`, messageId, action, senderName: m.senderName, text: m.text, at: new Date().toISOString(), muteHours: action === "mute" ? muteHours : undefined })
  db.modLog.splice(20)
}
