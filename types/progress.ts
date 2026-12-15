import type { Question } from "./question"

/** One row of the accuracy drill-down (subject, chapter or topic). Accuracy is correct ÷ answered (0–1). */
export type ProgressStat = {
  id: string
  name: string
  /** Subject for chapters, chapter for topics. */
  parentId?: string
  /** null when nothing in it has been answered yet. */
  accuracy: number | null
  answered: number
  correct: number
  testsTaken: number
  /** Average seconds spent per question. */
  avgTimeSec: number
}

export type TimelinePoint = {
  /** ISO date (Bangladesh day). */
  date: string
  accuracy: number
  tests: number
  answered: number
}

export type ProgressReport = {
  overall: { accuracy: number | null; answered: number; correct: number; testsTaken: number; avgTimeSec: number }
  subjects: ProgressStat[]
  chapters: ProgressStat[]
  topics: ProgressStat[]
  timeline: TimelinePoint[]
}

/** A question the student got wrong at least once (Mistake notebook). */
export type Mistake = {
  question: Question
  subjectName: string
  chapterName: string
  topicName: string
  timesWrong: number
  lastWrongAt: string
  /** The latest answer to it was correct. */
  fixedLater: boolean
  /** The student's last wrong choice. */
  lastChoice: Question["correct"] | null
  attemptId: string
}
