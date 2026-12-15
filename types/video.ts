/** Mirrors the planned Django `Video` model (unlisted YouTube). */
export type Video = {
  id: string
  title: string
  youtubeId: string
  subjectId: string
  chapterId: string
  batchIds: string[]
  teacherId: string
  teacherName: string
  notes: string
  durationSec: number
  watched?: boolean
  createdAt: string
}
