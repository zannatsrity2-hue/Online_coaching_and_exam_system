import type { Level } from "./syllabus"

export type OptionId = "a" | "b" | "c" | "d"

export type QuestionOption = {
  id: OptionId
  /** May contain $...$ / $$...$$ math. */
  text: string
  imageUrl?: string
}

export type QuestionSource =
  | { type: "board"; board: string; year: number }
  | { type: "school"; name: string }
  | { type: "college"; name: string }

export type Difficulty = "easy" | "medium" | "hard"

/** Full question as teachers see it. Mirrors the planned Django `Question` model. */
export type Question = {
  id: string
  level: Level
  subjectId: string
  chapterId: string
  topicId: string
  /** May contain $...$ / $$...$$ math. */
  text: string
  imageUrl?: string
  options: QuestionOption[]
  correct: OptionId
  explanation: string
  source: QuestionSource
  difficulty: Difficulty
  createdAt: string
}

/** What a student receives while taking an exam: no answer, no explanation. */
export type ExamQuestion = Omit<Question, "correct" | "explanation" | "createdAt">
