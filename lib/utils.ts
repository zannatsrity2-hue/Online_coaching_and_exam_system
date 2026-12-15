export { cn } from "cn"

/** Clamp a number into [min, max]. */
export function clamp(n: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, n))
}

/** Wait helper used by the mock layer. */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** First letters of the first two words, for initials avatars ("শিক্ষকের নাম" → "শন"). */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    // Skip number words ("শিক্ষার্থী ০১" → "শ", not "শ০").
    .filter((w) => !/^[0-9০-৯]/.test(w))
    .slice(0, 2)
    // First letter only: skips brackets and punctuation ("(নাম লুকানো)" → "ন").
    .map((w) => /\p{L}/u.exec(w)?.[0] ?? "")
    .join("")
}
