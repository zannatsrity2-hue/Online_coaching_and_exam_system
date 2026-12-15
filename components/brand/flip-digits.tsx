"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { toBnDigits } from "@/lib/bn"

export type FlipGroup = {
  value: number
  /** Unit label under the tiles, e.g. "দিন". */
  label?: string
  /** Pad with zeros to at least this many tiles (days use 3, the rest 2). */
  minDigits?: number
}

export type FlipTone = "default" | "warn" | "danger"

type FlipDigitsProps = {
  groups: readonly FlipGroup[]
  size?: "sm" | "md" | "lg"
  tone?: FlipTone
  /** Use Bangla digits on the tiles. Off by default to match the hero's Poppins digits. */
  bangla?: boolean
  /** Unit labels in white, for ink backgrounds. */
  onDark?: boolean
  /** Full sentence for screen readers, e.g. "পরীক্ষা শুরু হতে বাকি ১২ দিন ৩ ঘণ্টা". */
  "aria-label": string
  /** Set to "timer" for live countdowns. */
  role?: "timer" | "img"
  className?: string
}

const SIZES = {
  sm: "[--w:26px] [--h:38px] [--fs:22px] [--r:6px]",
  md: "[--w:26px] [--h:38px] [--fs:22px] [--r:6px] min-[420px]:[--w:34px] min-[420px]:[--h:50px] min-[420px]:[--fs:30px] min-[420px]:[--r:7px] sm:[--w:42px] sm:[--h:60px] sm:[--fs:38px] sm:[--r:8px]",
  lg: "[--w:26px] [--h:40px] [--fs:24px] [--r:6px] min-[420px]:[--w:34px] min-[420px]:[--h:50px] min-[420px]:[--fs:30px] sm:[--w:58px] sm:[--h:84px] sm:[--fs:54px] sm:[--r:10px]",
} as const

const TILE_TONE: Record<FlipTone, { top: string; bottom: string }> = {
  default: { top: "bg-ink-hover", bottom: "bg-ink" },
  warn: { top: "bg-warn", bottom: "bg-warn" },
  danger: { top: "bg-danger", bottom: "bg-danger" },
}

/** One flip tile. Keeps the previous character so the flap can show old → new. */
function FlipTile({ char, tone }: { char: string; tone: FlipTone }) {
  const [shown, setShown] = React.useState(char)
  const [prev, setPrev] = React.useState(char)
  const [flips, setFlips] = React.useState(0)
  // Update state during render when the prop changes (React's "previous props" pattern).
  if (char !== shown) {
    setPrev(shown)
    setShown(char)
    setFlips((n) => n + 1)
  }
  const t = TILE_TONE[tone]
  const half = "absolute inset-x-0 h-1/2 overflow-hidden backface-hidden"
  const glyph = "block h-(--h) text-center leading-(--h)"

  return (
    <span className="relative inline-block h-(--h) w-(--w) rounded-(--r) shadow-[0_2px_0_rgb(0_0_0/0.25)] perspective-[300px] transition-colors duration-200">
      {/* static: new top, old bottom */}
      <span className={cn(half, "top-0 rounded-t-(--r)", t.top)}>
        <span className={glyph}>{shown}</span>
      </span>
      <span className={cn(half, "bottom-0 rounded-b-(--r)", t.bottom)}>
        <span className={cn(glyph, "-translate-y-1/2")}>{prev}</span>
      </span>
      {flips > 0 && (
        <>
          <span key={`t${flips}`} className={cn(half, "top-0 origin-bottom rounded-t-(--r) animate-flip-top", t.top)}>
            <span className={glyph}>{prev}</span>
          </span>
          <span key={`b${flips}`} className={cn(half, "bottom-0 origin-top rounded-b-(--r) animate-flip-bottom", t.bottom)}>
            <span className={cn(glyph, "-translate-y-1/2")}>{shown}</span>
          </span>
        </>
      )}
      {/* hinge line */}
      <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/45" />
    </span>
  )
}

/**
 * 2D flip-digit counter with the 3D hero's look: dark tiles, white Poppins digits, orange colon dots.
 * Used for the exam timer, live-exam countdowns and the hero fallback.
 */
export function FlipDigits({
  groups,
  size = "md",
  tone = "default",
  bangla = false,
  onDark = false,
  role = "timer",
  className,
  ...aria
}: FlipDigitsProps) {
  return (
    <div
      role={role}
      aria-label={aria["aria-label"]}
      aria-live="off"
      className={cn("inline-flex items-start gap-1.5 sm:gap-2", SIZES[size], className)}
    >
      {groups.map((g, gi) => {
        const raw = String(Math.max(0, Math.trunc(g.value))).padStart(g.minDigits ?? 2, "0")
        const chars = Array.from(bangla ? toBnDigits(raw) : raw)
        return (
          <React.Fragment key={gi}>
            {gi > 0 && (
              <span aria-hidden="true" className="flex h-(--h) flex-col items-center justify-center gap-[calc(var(--h)*0.22)] px-0.5">
                <span className="size-[calc(var(--fs)*0.16)] min-h-1 min-w-1 rounded-full bg-orange" />
                <span className="size-[calc(var(--fs)*0.16)] min-h-1 min-w-1 rounded-full bg-orange" />
              </span>
            )}
            <span aria-hidden="true" className="flex flex-col items-center gap-1.5">
              <span className={cn("flex gap-[3px] text-(length:--fs) font-bold text-white", bangla ? "font-heading" : "num")}>
                {chars.map((c, ci) => (
                  // Key by position from the right so "99" → "100" keeps the unit tiles stable.
                  <FlipTile key={chars.length - ci} char={c} tone={tone} />
                ))}
              </span>
              {g.label && (
                <span className={cn("font-heading text-[13px] font-semibold", onDark ? "text-white/80" : "text-ink-2")}>
                  {g.label}
                </span>
              )}
            </span>
          </React.Fragment>
        )
      })}
    </div>
  )
}
