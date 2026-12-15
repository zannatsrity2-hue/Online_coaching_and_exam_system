"use client"

import { FlipDigits, type FlipTone } from "./flip-digits"
import { useNow } from "./use-now"
import { splitCountdown, toBnDigits } from "@/lib/bn"

type CountdownProps = {
  /** ISO date/time the countdown runs to. */
  target: string
  /** Show days (live exams, hero) or only minutes and seconds (exam timer under an hour). */
  units?: "dhms" | "hms" | "ms"
  size?: "sm" | "md" | "lg"
  /** "auto" turns warn under 5 minutes and danger under 1 minute (exam timer rule). */
  tone?: FlipTone | "auto"
  onDark?: boolean
  /** Prefix for the screen-reader sentence, e.g. "পরীক্ষা শুরু হতে বাকি". */
  srPrefix?: string
  className?: string
}

/** FlipDigits wired to a live clock. */
export function Countdown({
  target,
  units = "dhms",
  size = "md",
  tone = "default",
  onDark,
  srPrefix = "বাকি সময়",
  className,
}: CountdownProps) {
  const now = useNow()
  const left = now === null ? 0 : Math.max(0, new Date(target).getTime() - now)
  const { days, hours, minutes, seconds } = splitCountdown(left)

  const resolvedTone: FlipTone =
    tone !== "auto" ? tone : now === null ? "default" : left < 60_000 ? "danger" : left < 300_000 ? "warn" : "default"

  const groups =
    units === "dhms"
      ? [
          { value: days, label: "দিন", minDigits: days > 99 ? 3 : 2 },
          { value: hours, label: "ঘণ্টা" },
          { value: minutes, label: "মিনিট" },
          { value: seconds, label: "সেকেন্ড" },
        ]
      : units === "hms"
        ? [
            { value: days * 24 + hours, label: "ঘণ্টা" },
            { value: minutes, label: "মিনিট" },
            { value: seconds, label: "সেকেন্ড" },
          ]
        : [
            { value: (days * 24 + hours) * 60 + minutes, label: "মিনিট" },
            { value: seconds, label: "সেকেন্ড" },
          ]

  const spoken =
    now === null
      ? srPrefix
      : `${srPrefix}: ${groups.map((g) => `${toBnDigits(g.value)} ${g.label}`).join(" ")}`

  return (
    <FlipDigits
      groups={groups}
      size={size}
      tone={resolvedTone}
      onDark={onDark}
      aria-label={spoken}
      className={className}
    />
  )
}
