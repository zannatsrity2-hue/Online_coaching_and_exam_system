export type NotificationType = "exam" | "result" | "doubt" | "notice" | "chat"

/** Mirrors the planned Django `Notification` model. */
export type Notification = {
  id: string
  type: NotificationType
  title: string
  body: string
  /** In-app link to the target. */
  href: string
  createdAt: string
  read: boolean
}
