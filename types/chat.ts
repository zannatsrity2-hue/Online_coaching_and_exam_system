import type { Role } from "./user"

export type ChatRoom = {
  id: string
  batchId: string
  name: string
  unread: number
  /** True while a live exam for this batch is running. */
  locked: boolean
  /** Set while a moderator has muted the current user (ISO time the mute ends). */
  mutedUntil?: string
  lastMessageAt?: string
}

/** Mirrors the planned Django `Message` model. */
export type Message = {
  id: string
  roomId: string
  senderId: string
  senderName: string
  senderRole: Role
  text: string
  imageUrl?: string
  createdAt: string
  reported?: boolean
}
