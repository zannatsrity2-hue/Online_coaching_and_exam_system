import type { Attempt, Exam } from "@/types/exam"
import type { OptionId } from "@/types/question"
import { buildExams, questionsForExam, resolveExam } from "./exams"
import { placeholderStudents } from "./users"
import { DAY, HOUR } from "./time"

/** Deterministic 0–1 value from a string, so the class looks the same on every load. */
function rand(seed: string): number {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return ((h >>> 0) % 10_000) / 10_000
}

const OPTS: OptionId[] = ["a", "b", "c", "d"]

function makeAttempt(id: string, exam: Exam, userId: string, skill: number, daysAgo: number): Attempt {
  const qs = questionsForExam(exam)
  const answers = qs.map((q, j) => {
    const r = rand(`${id}|${j}`)
    const choice: OptionId | null = r < 0.08 ? null : r < 0.08 + skill * 0.92 ? q.correct : (OPTS.find((o) => o !== q.correct && rand(`${id}|${j}|${o}`) > 0.3) ?? OPTS.find((o) => o !== q.correct) ?? "a")
    return { questionId: q.id, choice, isCorrect: choice === q.correct, timeSpentSec: 20 + Math.round(rand(`${id}|t${j}`) * 70) }
  })
  const correct = answers.filter((a) => a.isCorrect).length
  const skipped = answers.filter((a) => a.choice === null).length
  const wrong = answers.length - correct - skipped
  const submitted = Date.now() - daysAgo * DAY + Math.round(rand(id) * 3 * HOUR)
  const timeTakenSec = answers.reduce((s, a) => s + a.timeSpentSec, 0)
  return {
    id,
    examId: exam.id,
    userId,
    startedAt: new Date(submitted - timeTakenSec * 1000).toISOString(),
    submittedAt: new Date(submitted).toISOString(),
    score: Math.max(0, correct * exam.settings.marksPerQuestion - wrong * exam.settings.negativeMarking),
    totalMarks: answers.length * exam.settings.marksPerQuestion,
    correct,
    wrong,
    skipped,
    timeTakenSec,
    answers,
    tabSwitches: rand(`${id}|tab`) < 0.15 ? 1 : 0,
  }
}

/**
 * Placeholder classmates' attempts (ids start with "syn-"), for teacher reports and student pages.
 * Rebuilt on every load and never saved, so they never mix with the demo student's own data.
 */
export function buildClassAttempts(): Attempt[] {
  const exams = buildExams()
  const liveEnded = exams.find((e) => e.id === "e-live-ended") as Exam
  const quick1 = resolveExam("ct-quick-ssc-phy-1", exams, []) as Exam
  const quick2 = resolveExam("ct-quick-ssc-phy-2", exams, []) as Exam
  const ssc = placeholderStudents.filter((s) => s.level === "ssc")
  const out: Attempt[] = []

  ssc.forEach((s, i) => {
    const skill = 0.35 + rand(s.id) * 0.55
    out.push(makeAttempt(`syn-live-${s.id}`, liveEnded, s.id, skill, 6))
    out.push(makeAttempt(`syn-q1-${s.id}`, quick1, s.id, Math.max(0.2, skill - 0.1), 12 + (i % 5)))
    out.push(makeAttempt(`syn-q2-${s.id}`, quick2, s.id, skill, 3 + (i % 4)))
  })

  // Rank the live exam by score, then by time.
  const live = out.filter((a) => a.examId === liveEnded.id).sort((a, b) => b.score - a.score || a.timeTakenSec - b.timeTakenSec)
  live.forEach((a, i) => (a.rank = i + 1))
  return out
}

export const isClassAttempt = (a: Attempt) => a.id.startsWith("syn-")
