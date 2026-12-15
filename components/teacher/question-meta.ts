import { toBnDigits } from "@/lib/bn"
import type { Difficulty, QuestionSource } from "@/types/question"

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: "সহজ", medium: "মাঝারি", hard: "কঠিন" }

export const SOURCE_LABEL: Record<QuestionSource["type"], string> = { board: "বোর্ড", school: "স্কুল", college: "কলেজ" }

/** Education boards of Bangladesh (for "বোর্ড + সাল" sources). */
export const BOARDS = [
  "ঢাকা বোর্ড",
  "রাজশাহী বোর্ড",
  "কুমিল্লা বোর্ড",
  "যশোর বোর্ড",
  "চট্টগ্রাম বোর্ড",
  "বরিশাল বোর্ড",
  "সিলেট বোর্ড",
  "দিনাজপুর বোর্ড",
  "ময়মনসিংহ বোর্ড",
  "মাদ্রাসা বোর্ড",
  "কারিগরি বোর্ড",
  "নমুনা বোর্ড",
] as const

/** "ঢাকা বোর্ড ২০২৪", "স্কুল: নমুনা স্কুল" */
export function sourceText(s: QuestionSource): string {
  if (s.type === "board") return `${s.board} ${toBnDigits(s.year)}`
  return `${SOURCE_LABEL[s.type]}: ${s.name}`
}
