"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export type SegItem<T extends string> = { value: T; label: React.ReactNode; disabled?: boolean }

type SegTabsProps<T extends string> = {
  items: readonly SegItem<T>[]
  value: T
  onValueChange: (value: T) => void
  /** Required: what the group switches, e.g. "পরীক্ষার স্তর". */
  "aria-label": string
  /** When the tabs control panels, pass the panel id prefix: panel ids become `${panelIdPrefix}-${value}`. */
  panelIdPrefix?: string
  size?: "sm" | "md"
  fullWidth?: boolean
  className?: string
}

/**
 * The hero's segmented control: white track, ink active pill.
 * Keyboard: ← → Home End move and select (automatic activation), as in the WAI-ARIA tabs pattern.
 */
export function SegTabs<T extends string>({
  items,
  value,
  onValueChange,
  panelIdPrefix,
  size = "md",
  fullWidth = false,
  className,
  ...aria
}: SegTabsProps<T>) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])
  const enabled = items.map((it, i) => (it.disabled ? -1 : i)).filter((i) => i >= 0)

  function onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const pos = enabled.indexOf(index)
    let next: number | undefined
    if (e.key === "ArrowRight") next = enabled[(pos + 1) % enabled.length]
    else if (e.key === "ArrowLeft") next = enabled[(pos - 1 + enabled.length) % enabled.length]
    else if (e.key === "Home") next = enabled[0]
    else if (e.key === "End") next = enabled[enabled.length - 1]
    if (next === undefined) return
    e.preventDefault()
    refs.current[next]?.focus()
    onValueChange(items[next].value)
  }

  return (
    <div
      role="tablist"
      aria-label={aria["aria-label"]}
      className={cn(
        "inline-flex max-w-full gap-0.5 overflow-x-auto rounded-seg bg-surface p-1 shadow-card [scrollbar-width:none]",
        fullWidth && "flex w-full",
        className
      )}
    >
      {items.map((it, i) => {
        const selected = it.value === value
        return (
          <button
            key={it.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={panelIdPrefix ? `${panelIdPrefix}-tab-${it.value}` : undefined}
            aria-selected={selected}
            aria-controls={panelIdPrefix ? `${panelIdPrefix}-${it.value}` : undefined}
            tabIndex={selected ? 0 : -1}
            disabled={it.disabled}
            onClick={() => onValueChange(it.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "shrink-0 rounded-seg-inner font-heading font-semibold whitespace-nowrap transition-colors duration-200",
              size === "md" ? "min-h-[42px] px-[18px] py-2 text-[15px]" : "min-h-9 px-3.5 py-1.5 text-sm",
              fullWidth && "flex-1",
              selected ? "bg-ink text-white" : "text-ink-2 hover:bg-al-0 hover:text-ink",
              "disabled:cursor-not-allowed disabled:opacity-50"
            )}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}
