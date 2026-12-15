import type { Attempt, AttemptSummary, Exam, ExamSettings, ExamState, ExamType, ExamWithStatus } from "./exam"
import type { Difficulty, OptionId, Question, QuestionSource } from "./question"
import type { Level } from "./syllabus"
import type { User } from "./user"
import type { ProgressReport } from "./progress"
import type { DoubtWithContext } from "./doubt"

/** Create / update a question (teacher form and import). */
export type QuestionInput = {
  level: Level
  subjectId: string
  chapterId: string
  topicId: string
  text: string
  imageUrl?: string
  options: { id: OptionId; text: string; imageUrl?: string }[]
  correct: OptionId
  explanation: string
  source: QuestionSource
  difficulty: Difficulty
}

export type QuestionFilters = {
  search?: string
  level?: Level
  subjectId?: string
  chapterId?: string
  topicId?: string
  source?: QuestionSource["type"]
  difficulty?: Difficulty
}

/** Create / update an exam (teacher stepper). */
export type ExamInput = {
  title: string
  type: ExamType
  level: Level
  subjectId: string
  chapterIds: string[]
  batchId?: string
  questionIds: string[]
  durationSec: number
  start?: string
  end?: string
  settings: ExamSettings
  /** "draft" keeps it hidden from students; otherwise it is scheduled / live by its times. */
  state: Extract<ExamState, "draft" | "scheduled">
}

/** Teacher exam list row: status plus the workflow state and real participant count. */
export type TeacherExam = ExamWithStatus & { participants: number; batchName?: string }

export type QuestionStat = {
  question: Question
  index: number
  correctRate: number
  answered: number
  skipped: number
}

export type ExamReport = {
  exam: Exam
  batchName?: string
  participants: number
  avgScore: number
  avgPercent: number
  highest: number
  lowest: number
  avgTimeSec: number
  /** Count of students per 10% score band (0–9%, 10–19% … 90–100%). */
  distribution: { band: number; count: number }[]
  questions: QuestionStat[]
  students: { attempt: Attempt; student: Pick<User, "id" | "name" | "institution"> }[]
}

export type TeacherDashboard = {
  pendingDoubts: number
  upcomingExams: TeacherExam[]
  lastExam: { exam: Exam; avgPercent: number; participants: number } | null
  questionCount: number
  studentCount: number
}

export type StudentPerformance = {
  student: User
  batchNames: string[]
  report: ProgressReport
  attempts: AttemptSummary[]
}

/** Doubt as the teacher's inbox shows it. */
export type InboxDoubt = DoubtWithContext & { studentInstitution?: string }

/** One parsed row of an import file, with any problems found. */
export type ImportRow = {
  row: number
  input?: QuestionInput
  errors: string[]
  /** Raw cells, for showing in the preview table. */
  raw: Record<string, string>
}
