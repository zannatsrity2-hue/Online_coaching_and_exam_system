import type { Level } from "./syllabus"

export type Role = "student" | "teacher" | "admin"

/** Mirrors the planned Django `User` model. */
export type User = {
  id: string
  name: string
  role: Role
  phone: string
  email?: string
  avatarUrl?: string
  institution?: string
  /** Students and teachers belong to batches; admins do not. */
  batchIds: string[]
  /** Students only. */
  level?: Level
  examYear?: number
  /** Teachers only: subjects they teach. */
  subjectIds?: string[]
  showOnLeaderboard: boolean
  blocked?: boolean
  /** Set by chat moderation: the user cannot send chat messages until then (ISO). */
  mutedUntil?: string
  createdAt: string
}

export type Batch = {
  id: string
  name: string
  code: string
  level: Level
  teacherIds: string[]
  studentIds: string[]
  createdAt: string
}

export type LoginInput = { identifier: string; password: string }

export type RegisterInput = {
  name: string
  phone: string
  email?: string
  password: string
  level: Level
  examYear: number
  institution: string
  batchCode?: string
}

export type AuthSession = { user: User; token: string }

export type NotificationPrefs = {
  examReminders: boolean
  results: boolean
  doubtReplies: boolean
  notices: boolean
}

export type ProfileUpdateInput = Partial<Pick<User, "name" | "email" | "institution" | "level" | "examYear" | "avatarUrl" | "showOnLeaderboard">>

export type ChangePasswordInput = { current: string; next: string }
