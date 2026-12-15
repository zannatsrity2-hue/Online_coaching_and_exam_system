/** Exam levels. `admission` (ভর্তি) appears only in the hero countdown, not in the question bank. */
export type Level = "ssc" | "hsc"

export type Subject = {
  id: string
  level: Level
  name: string
  /** lucide icon name used on subject cards. */
  icon: string
  chapterCount: number
}

export type Chapter = {
  id: string
  subjectId: string
  number: number
  name: string
  topicCount: number
}

export type Topic = {
  id: string
  chapterId: string
  name: string
}

export type MasteryLevel = "weak" | "average" | "strong"

/** A student's standing on one chapter. Accuracy is a 0–1 ratio. */
export type ChapterProgress = {
  chapterId: string
  accuracy: number
  testsTaken: number
  mastery: MasteryLevel
}

export type TopicProgress = {
  topicId: string
  accuracy: number
  attempted: number
}

export type SubjectProgress = {
  subjectId: string
  accuracy: number
  testsTaken: number
}
