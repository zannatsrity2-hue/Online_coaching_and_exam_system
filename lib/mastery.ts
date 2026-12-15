import type { MasteryLevel } from "@/types/syllabus"

/** Accuracy (0–1) → mastery level. Strong ≥ 80%, Average ≥ 50%, otherwise Weak. */
export const masteryFromAccuracy = (ratio: number): MasteryLevel =>
  ratio >= 0.8 ? "strong" : ratio >= 0.5 ? "average" : "weak"
