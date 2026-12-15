import type { Level } from "./syllabus"
import type { OptionId, Question } from "./question"
import type { Chapter, Topic } from "./syllabus"

export type ExamType = "practice" | "live"

/** Display status. `registration` = live exam open for sign-up but not started. */
export type ExamStatus = "live" | "upcoming" | "ended" | "registration"

/** Teacher-side workflow state. */
export type ExamState = "draft" | "scheduled" | "live" | "ended"

export type ExamSettings = {
  marksPerQuestion: number
  /** Marks taken off per wrong answer, 0 for none (e.g. 0.25). */
  negativeMarking: number
  shuffleQuestions: boolean
  shuffleOptions: boolean
  oneAttempt: boolean
}

/** Mirrors the planned Django `Exam` model. */
export type Exam = {
  id: string
  title: string
  type: ExamType
  level: Level
  subjectId: string
  chapterIds: string[]
  questionCount: number
  durationSec: number
  /** Live exams only (ISO). */
  start?: string
  end?: string
  batchId?: string
  settings: ExamSettings
  state: ExamState
  participants: number
  createdBy: string
  /** Fixed question list (chapter tests, retests, teacher-picked exams). Otherwise drawn by chapter. */
  questionIds?: string[]
}

/** Exam as a student sees it in lists: status plus their own registration and attempt. */
export type ExamWithStatus = Exam & { status: ExamStatus; registered?: boolean; myAttemptId?: string }

/** The three test types on a chapter page. */
export type ChapterTestKind = "quick" | "full" | "board"

export type ExamBrief = Pick<Exam, "id" | "title" | "type" | "level" | "subjectId" | "chapterIds">

/** History rows: the attempt without per-question answers, plus the exam it belongs to. */
export type AttemptSummary = Omit<Attempt, "answers"> & { exam: ExamBrief }

export type AttemptAnswer = {
  questionId: string
  choice: OptionId | null
  isCorrect: boolean
  timeSpentSec: number
  markedForReview?: boolean
}

/** Mirrors the planned Django `Attempt` model. */
export type Attempt = {
  id: string
  examId: string
  userId: string
  startedAt: string
  submittedAt: string
  score: number
  totalMarks: number
  correct: number
  wrong: number
  skipped: number
  timeTakenSec: number
  /** Live exams only. */
  rank?: number
  answers: AttemptAnswer[]
  tabSwitches: number
}

/** Result page payload: the attempt plus full questions (with answers) for the solutions list. */
export type AttemptResult = Attempt & { exam: Exam; questions: Question[]; topics: Topic[]; chapters: Chapter[] }

export type SubmitAnswersInput = {
  answers: Pick<AttemptAnswer, "questionId" | "choice" | "timeSpentSec" | "markedForReview">[]
  tabSwitches: number
}
