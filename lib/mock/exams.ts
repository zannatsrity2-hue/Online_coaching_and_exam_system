import type { Attempt, ChapterTestKind, Exam, ExamStatus } from "@/types/exam"
import type { Question } from "@/types/question"
import { questions } from "./questions"
import { chapters } from "./syllabus"
import { ago, DAY, fromNow, HOUR, MIN } from "./time"

const practiceSettings = { marksPerQuestion: 1, negativeMarking: 0, shuffleQuestions: true, shuffleOptions: true, oneAttempt: false }
const liveSettings = { marksPerQuestion: 1, negativeMarking: 0.25, shuffleQuestions: true, shuffleOptions: true, oneAttempt: true }

/** Built on each call so live-exam times stay relative to now. */
export function buildExams(): Exam[] {
  return [
    {
      id: "e-live-now", title: "সাপ্তাহিক লাইভ পরীক্ষা — পদার্থবিজ্ঞান (নমুনা)", type: "live", level: "ssc",
      subjectId: "ssc-phy", chapterIds: ["ssc-phy-1", "ssc-phy-2"], questionCount: 10, durationSec: 20 * 60,
      start: ago(5 * MIN), end: fromNow(55 * MIN), batchId: "b-ssc27-a",
      settings: liveSettings, state: "live", participants: 0, createdBy: "u-teacher-1",
    },
    {
      id: "e-live-reg", title: "মডেল টেস্ট ০১ — পদার্থবিজ্ঞান (নমুনা)", type: "live", level: "ssc",
      subjectId: "ssc-phy", chapterIds: ["ssc-phy-1", "ssc-phy-2"], questionCount: 10, durationSec: 25 * 60,
      start: fromNow(2 * DAY + 3 * HOUR), end: fromNow(2 * DAY + 4 * HOUR), batchId: "b-ssc27-a",
      settings: liveSettings, state: "scheduled", participants: 0, createdBy: "u-teacher-1",
    },
    {
      id: "e-live-soon", title: "মডেল টেস্ট ০২ — রসায়ন (নমুনা)", type: "live", level: "ssc",
      subjectId: "ssc-chem", chapterIds: ["ssc-chem-1"], questionCount: 10, durationSec: 25 * 60,
      start: fromNow(9 * DAY), end: fromNow(9 * DAY + HOUR), batchId: "b-ssc27-a",
      settings: liveSettings, state: "scheduled", participants: 0, createdBy: "u-teacher-1",
    },
    {
      id: "e-live-hsc", title: "সাপ্তাহিক লাইভ পরীক্ষা — HSC পদার্থবিজ্ঞান (নমুনা)", type: "live", level: "hsc",
      subjectId: "hsc-phy1", chapterIds: ["hsc-phy1-1"], questionCount: 10, durationSec: 20 * 60,
      start: fromNow(4 * DAY), end: fromNow(4 * DAY + HOUR), batchId: "b-hsc27-a",
      settings: liveSettings, state: "scheduled", participants: 0, createdBy: "u-teacher-1",
    },
    {
      id: "e-live-ended", title: "সাপ্তাহিক লাইভ পরীক্ষা — গত সপ্তাহ (নমুনা)", type: "live", level: "ssc",
      subjectId: "ssc-phy", chapterIds: ["ssc-phy-1"], questionCount: 5, durationSec: 10 * 60,
      start: ago(6 * DAY), end: ago(6 * DAY - HOUR), batchId: "b-ssc27-a",
      settings: liveSettings, state: "ended", participants: 0, createdBy: "u-teacher-1",
    },
  ]
}

/* ------------------------------------------------------------------ */
/* Chapter tests and retests have ids that encode how to rebuild them, */
/* so they survive a page reload without being stored anywhere.        */
/* ------------------------------------------------------------------ */
export const CHAPTER_TESTS: Record<ChapterTestKind, { label: string; count: number; secondsPerQuestion: number }> = {
  quick: { label: "কুইক টেস্ট", count: 10, secondsPerQuestion: 60 },
  full: { label: "পূর্ণ অধ্যায়", count: 25, secondsPerQuestion: 72 },
  board: { label: "বোর্ড প্রশ্ন", count: 40, secondsPerQuestion: 60 },
}

export const chapterTestId = (kind: ChapterTestKind, chapterId: string) => `ct-${kind}-${chapterId}`

function chapterTest(kind: ChapterTestKind, chapterId: string): Exam | undefined {
  const chapter = chapters.find((c) => c.id === chapterId)
  if (!chapter) return undefined
  const cfg = CHAPTER_TESTS[kind]
  const pool = questions.filter((q) => q.chapterId === chapterId && (kind !== "board" || q.source.type === "board"))
  const picked = pool.slice(0, cfg.count)
  return {
    id: chapterTestId(kind, chapterId),
    title: `${cfg.label} — ${chapter.name}`,
    type: "practice",
    level: chapterId.startsWith("hsc") ? "hsc" : "ssc",
    subjectId: chapter.subjectId,
    chapterIds: [chapterId],
    questionIds: picked.map((q) => q.id),
    questionCount: picked.length,
    durationSec: Math.max(60, picked.length * cfg.secondsPerQuestion),
    settings: practiceSettings,
    state: "live",
    participants: 0,
    createdBy: "system",
  }
}

/** Practice exam made of the questions answered wrong (or skipped) in one attempt. */
function retest(attemptId: string, attempts: Attempt[], base: (id: string) => Exam | undefined): Exam | undefined {
  const a = attempts.find((x) => x.id === attemptId)
  if (!a) return undefined
  const src = base(a.examId)
  const ids = a.answers.filter((x) => !x.isCorrect).map((x) => x.questionId)
  if (!src || !ids.length) return undefined
  return {
    ...src,
    id: `rt-${attemptId}`,
    title: `ভুলগুলো আবার — ${src.title}`,
    type: "practice",
    questionIds: ids,
    questionCount: ids.length,
    durationSec: Math.max(60, ids.length * 60),
    settings: practiceSettings,
    start: undefined,
    end: undefined,
    state: "live",
  }
}

/** Mistake-notebook practice: "mk-3.7.12" = questions q-3, q-7, q-12. */
export const mistakesExamId = (questionIds: string[]) => `mk-${questionIds.map((id) => id.replace(/^q-/, "")).join(".")}`

function mistakesExam(id: string): Exam | undefined {
  const ids = id.slice(3).split(".").filter(Boolean).map((n) => `q-${n}`)
  const qs = ids.map((x) => questions.find((q) => q.id === x)).filter((q): q is Question => !!q)
  if (!qs.length) return undefined
  return {
    id,
    title: "ভুলের খাতা থেকে অনুশীলন",
    type: "practice",
    level: qs[0].level,
    subjectId: qs[0].subjectId,
    chapterIds: [...new Set(qs.map((q) => q.chapterId))],
    questionIds: qs.map((q) => q.id),
    questionCount: qs.length,
    durationSec: Math.max(60, qs.length * 60),
    settings: practiceSettings,
    state: "live",
    participants: 0,
    createdBy: "system",
  }
}

/** Find any exam by id: stored exams first, then rebuildable chapter tests and retests. */
export function resolveExam(id: string, exams: Exam[], attempts: Attempt[]): Exam | undefined {
  const base = (x: string): Exam | undefined => {
    const stored = exams.find((e) => e.id === x)
    if (stored) return stored
    const m = /^ct-(quick|full|board)-(.+)$/.exec(x)
    if (m) return chapterTest(m[1] as ChapterTestKind, m[2])
    return undefined
  }
  if (id.startsWith("rt-")) return retest(id.slice(3), attempts, base)
  if (id.startsWith("mk-")) return mistakesExam(id)
  return base(id)
}

/** Registration opens 3 days before a live exam; earlier than that it is "upcoming". */
export function examStatus(exam: Exam, now = Date.now()): ExamStatus {
  if (exam.type === "practice") return "live"
  const start = exam.start ? new Date(exam.start).getTime() : 0
  const end = exam.end ? new Date(exam.end).getTime() : 0
  if (now >= end) return "ended"
  if (now >= start) return "live"
  return start - now <= 3 * DAY ? "registration" : "upcoming"
}

export function questionsForExam(exam: Exam): Question[] {
  if (exam.questionIds) {
    return exam.questionIds.map((id) => questions.find((q) => q.id === id)).filter((q): q is Question => !!q)
  }
  return questions.filter((q) => exam.chapterIds.includes(q.chapterId)).slice(0, exam.questionCount)
}

/** Past attempts of the demo student. */
export function buildAttempts(): Attempt[] {
  const mk = (id: string, examId: string, daysAgo: number, picks: (string | null)[], rank?: number): Attempt => {
    const exam = resolveExam(examId, buildExams(), []) as Exam
    const qs = questionsForExam(exam)
    const answers = qs.map((q, i) => {
      const choice = (picks[i] ?? null) as Attempt["answers"][number]["choice"]
      return { questionId: q.id, choice, isCorrect: choice === q.correct, timeSpentSec: 30 + ((i * 17) % 60) }
    })
    const correct = answers.filter((a) => a.isCorrect).length
    const skipped = answers.filter((a) => a.choice === null).length
    const wrong = answers.length - correct - skipped
    const neg = exam.settings.negativeMarking
    return {
      id, examId, userId: "u-student-1",
      startedAt: ago(daysAgo * DAY + 15 * MIN), submittedAt: ago(daysAgo * DAY),
      score: Math.max(0, correct * exam.settings.marksPerQuestion - wrong * neg),
      totalMarks: answers.length * exam.settings.marksPerQuestion,
      correct, wrong, skipped,
      timeTakenSec: answers.reduce((s, a) => s + a.timeSpentSec, 0),
      rank, answers, tabSwitches: 0,
    }
  }
  // Oldest first in time; together they give the progress chart a few weeks of history.
  return [
    mk("at-7", "ct-quick-ssc-phy-1", 27, ["a", "c", "a", "a", "b", "d", "c", null, "a", "b"]),
    mk("at-6", "ct-quick-ssc-phy-2", 20, ["a", "d", "c", "c", "c", "a", "b", "a", null, "d"]),
    mk("at-5", "ct-quick-ssc-phy-1", 14, ["b", "c", "c", "d", "a", "d", "a", "b", "c", "c"]),
    mk("at-4", "ct-full-ssc-phy-2", 10, ["c", "d", "b", "a", "c", "b", "c", "b", "a", "b"]),
    mk("at-1", "ct-quick-ssc-phy-1", 4, ["b", "c", "b", "a", null, "d", "a", "b", "c", null]),
    mk("at-2", "ct-quick-ssc-phy-2", 2, ["c", "d", "b", "b", "d", "b", "c", "a", "a", "b"]),
    mk("at-3", "e-live-ended", 6, ["b", "c", "a", "d", "a"], 7),
  ].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}
