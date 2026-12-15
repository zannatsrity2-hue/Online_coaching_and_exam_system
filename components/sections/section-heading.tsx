import * as React from "react"
import { cn } from "@/lib/utils"

type SectionHeadingProps = {
  id: string
  eyebrow?: string
  title: React.ReactNode
  lead?: React.ReactNode
  /** Light text for ink backgrounds. */
  onDark?: boolean
  align?: "left" | "center"
  action?: React.ReactNode
  className?: string
}

/** Section title with a small ruler-tick eyebrow, as used across the home page. */
export function SectionHeading({ id, eyebrow, title, lead, onDark, align = "left", action, className }: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10",
        align === "center" && "flex-col items-center text-center",
        className
      )}
    >
      <div className={cn("max-w-2xl space-y-3", align === "center" && "mx-auto")}>
        {eyebrow && (
          <p
            className={cn(
              "inline-flex items-center gap-2 font-heading text-sm font-semibold",
              onDark ? "text-peach" : "text-orange-text"
            )}
          >
            <span aria-hidden="true" className="flex h-3 items-end gap-[3px]">
              <span className="h-3 w-px bg-current" />
              <span className="h-1.5 w-px bg-current" />
              <span className="h-1.5 w-px bg-current" />
              <span className="h-3 w-px bg-current" />
            </span>
            {eyebrow}
          </p>
        )}
        <h2 id={id} className={cn("text-h2", onDark && "text-white")}>
          {title}
        </h2>
        {lead && <p className={cn("text-[17px]", onDark ? "text-white/75" : "text-ink-2")}>{lead}</p>}
      </div>
      {action}
    </div>
  )
}
