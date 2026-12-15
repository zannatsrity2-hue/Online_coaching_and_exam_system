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

/** Teacher form for adding / editing a video class. */
export type VideoInput = {
  title: string
  /** Any YouTube link (watch, youtu.be, embed, shorts) or the bare 11-character id. */
  youtubeUrl: string
  subjectId: string
  chapterId: string
  batchIds: string[]
  notes: string
  durationMin: number
}

/** Pull the video id out of a YouTube link; null if it isn't one. */
export function parseYoutubeId(input: string): string | null {
  const s = input.trim()
  if (/^[\w-]{11}$/.test(s)) return s
  const m = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(s)
  return m ? m[1] : null
}
