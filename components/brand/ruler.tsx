import * as React from "react"
import { cn } from "@/lib/utils"
import { toBnDigits } from "@/lib/bn"

type RulerProps = {
  /** Needle position as a 0–1 ratio. Values outside 0–1 are clamped unless `offScale` is set. */
  value: number
  /** Labels under the major ticks. A number gives that many unlabelled major ticks. */
  majors?: readonly React.ReactNode[] | number
  /** Minor ticks between two majors. */
  minorPerGap?: number
  /** Text in the orange tag under the needle. */
  label?: React.ReactNode
  /** Accessible name, e.g. "সামগ্রিক নির্ভুলতা". Required unless decorative. */
  "aria-label"?: string
  /** Spoken value; defaults to the Bangla percentage. */
  valueText?: string
  size?: "sm" | "md"
  /** Let the needle sit past the end of the scale (404 page). */
  offScale?: boolean
  /** Pure decoration (e.g. a connector line): hidden from assistive tech, no progressbar role. */
  decorative?: boolean
  /** The needle element, for callers that drive it directly (e.g. scroll-linked, without re-rendering). */
  needleRef?: React.Ref<HTMLDivElement>
  className?: string
}

/**
 * The hero's ruler: ink baseline, tick marks, orange needle with a tag.
 * Reused as the progress bar for accuracy, exam progress, time used and step indicators.
 */
export function Ruler({
  value,
  majors = 11,
  minorPerGap = 3,
  label,
  valueText,
  size = "md",
  offScale = false,
  decorative = false,
  needleRef,
  className,
  ...aria
}: RulerProps) {
  const ratio = offScale ? value : Math.min(1, Math.max(0, value))
  const pct = ratio * 100
  const labels = typeof majors === "number" ? Array.from({ length: Math.max(2, majors) }, () => null) : majors
  const manyLabels = labels.length > 7
  const md = size === "md"

  const ticks: React.ReactNode[] = []
  labels.forEach((lab, i) => {
    ticks.push(
      <span key={`M${i}`} className={cn("relative w-px bg-ink", md ? "h-[26px]" : "h-3")}>
        {lab !== null && lab !== undefined && (
          <em
            className={cn(
              "absolute left-1/2 -translate-x-1/2 font-heading not-italic whitespace-nowrap text-ink-2",
              md ? "top-[30px] text-[12.5px] max-sm:text-[11px]" : "top-4 text-[11px]",
              manyLabels && i % 2 === 1 && "max-sm:hidden"
            )}
          >
            {lab}
          </em>
        )}
      </span>
    )
    if (i < labels.length - 1) {
      for (let m = 0; m < minorPerGap; m++) {
        ticks.push(<span key={`m${i}-${m}`} className={cn("w-px bg-ink", md ? "h-[14px]" : "h-1.5")} />)
      }
    }
  })

  return (
    <div
      {...(decorative
        ? { "aria-hidden": true }
        : {
            role: "progressbar",
            "aria-label": aria["aria-label"],
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            "aria-valuenow": Math.round(Math.min(100, Math.max(0, pct))),
            "aria-valuetext": valueText ?? `${toBnDigits(Math.round(pct))}%`,
          })}
      className={cn("relative", label ? (md ? "pb-12" : "pb-7") : md ? "pb-2" : "", className)}
    >
      <div className={cn("relative border-t-2 border-ink", md ? "h-16" : "h-6")}>
        <div aria-hidden="true" className="absolute inset-0 flex justify-between">
          {ticks}
        </div>
        <div
          ref={needleRef}
          aria-hidden="true"
          className={cn(
            "absolute w-0.5 -translate-x-1/2 bg-orange transition-[left] duration-800 ease-in-out",
            md ? "-top-3 h-12" : "-top-2 h-[26px]"
          )}
          style={{ left: `${pct}%` }}
        >
          <span
            className={cn(
              "absolute left-1/2 -translate-x-1/2 border-transparent border-t-orange",
              md ? "-top-2 border-[7px]" : "-top-1.5 border-[5px]"
            )}
          />
          {label && (
            <b
              className={cn(
                "absolute left-1/2 rounded font-heading font-semibold whitespace-nowrap text-white bg-orange-text",
                md ? "top-[64px] px-2 py-0.5 text-[13px]" : "top-7 px-1.5 py-px text-xs"
              )}
              // Keep the tag inside the ruler at both ends: 0% aligns left, 100% aligns right.
              style={{ transform: `translateX(-${Math.min(100, Math.max(0, pct))}%)` }}
            >
              {label}
            </b>
          )}
        </div>
      </div>
    </div>
  )
}
