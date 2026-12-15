import * as React from "react"
import { GearDecor, MasteryBadge, Ruler } from "@/components/brand"

type AuthSplitProps = {
  title: string
  lead?: React.ReactNode
  /** One line shown on the illustration panel (desktop). */
  panelLine: string
  /** Needle position on the panel ruler. */
  needle?: number
  children: React.ReactNode
}

/** Login / register / forgot-password layout: form on one side, an al-2 instrument panel on the other. */
export function AuthSplit({ title, lead, panelLine, needle = 0.62, children }: AuthSplitProps) {
  return (
    <div className="container-site py-8 md:py-12">
      <div className="grid overflow-hidden rounded-card bg-surface shadow-card lg:grid-cols-[1.05fr_1fr]">
        <div className="p-6 sm:p-10">
          <h1 className="text-h2">{title}</h1>
          {lead && <p className="mt-2 text-[15px] text-ink-2">{lead}</p>}
          <div className="mt-8">{children}</div>
        </div>

        <div aria-hidden="true" className="relative hidden flex-col justify-between overflow-hidden bg-al-2 p-10 lg:flex">
          <GearDecor size={260} teeth={20} tone="steel" spin className="absolute -top-20 -right-16" />
          <GearDecor size={120} teeth={12} tone="orange" spin reverse className="absolute top-36 right-40" />
          <GearDecor size={90} teeth={14} tone="ink" className="absolute -bottom-6 left-10 opacity-10" />
          <div className="relative mt-auto space-y-8">
            <div className="flex flex-wrap gap-2">
              <MasteryBadge level="weak" />
              <MasteryBadge level="average" />
              <MasteryBadge level="strong" />
            </div>
            <Ruler decorative value={needle} majors={["০", "২৫", "৫০", "৭৫", "১০০"]} minorPerGap={4} />
            <p className="max-w-sm font-heading text-2xl leading-snug font-bold text-ink">{panelLine}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
