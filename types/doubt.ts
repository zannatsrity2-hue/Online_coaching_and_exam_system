import type { Role } from "./user"

export type DoubtStatus = "open" | "answered" | "resolved"

export type DoubtReply = {
  id: string
  authorId: string
  authorName: string
  authorRole: Role
  text: string
  createdAt: string
}

/** Mirrors the planned Django `Doubt` model. */
export type Doubt = {
  id: string
  studentId: string
  studentName: string
  questionId: string
  attemptId?: string
  subjectId: string
  chapterId: string
  text: string
  status: DoubtStatus
  replies: DoubtReply[]
  createdAt: string
}

export type CreateDoubtInput = { questionId: string; attemptId?: string; text: string }
