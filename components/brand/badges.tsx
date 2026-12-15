import { CalendarClock, CheckCheck, ClipboardPen } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MasteryLevel } from "@/types/syllabus"
import type { ExamStatus } from "@/types/exam"

const pill = "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 font-heading text-[13px] font-semibold whitespace-nowrap"

const MASTERY: Record<MasteryLevel, { label: string; cls: string; bars: number }> = {
  weak: { label: "দুর্বল", cls: "bg-danger-tint text-danger", bars: 1 },
  average: { label: "মাঝারি", cls: "bg-warn-tint text-warn", bars: 2 },
  strong: { label: "শক্তিশালী", cls: "bg-success-tint text-success", bars: 3 },
}

/** Weak / Average / Strong. The 1–3 bar glyph means the level never relies on colour alone. */
export function MasteryBadge({ level, className }: { level: MasteryLevel; className?: string }) {
  const m = MASTERY[level]
  return (
    <span className={cn(pill, m.cls, className)}>
      <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3">
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={i * 4.5}
            y={8 - i * 3}
            width="3"
            height={4 + i * 3}
            rx="0.6"
            fill="currentColor"
            opacity={i < m.bars ? 1 : 0.25}
          />
        ))}
      </svg>
      {m.label}
    </span>
  )
}

export { masteryFromAccuracy } from "@/lib/mastery"

const STATUS: Record<ExamStatus, { label: string; cls: string }> = {
  live: { label: "লাইভ এখন", cls: "bg-orange-tint text-orange-text" },
  upcoming: { label: "শীঘ্রই", cls: "bg-al-0 text-ink-2 shadow-[inset_0_0_0_1px_var(--color-steel)]" },
  ended: { label: "শেষ হয়েছে", cls: "bg-al-2 text-ink-2" },
  registration: { label: "রেজিস্ট্রেশন চলছে", cls: "bg-success-tint text-success" },
}

/** Exam status: লাইভ এখন (pulsing dot), শীঘ্রই, শেষ হয়েছে, রেজিস্ট্রেশন চলছে. */
export function StatusBadge({ status, className }: { status: ExamStatus; className?: string }) {
  const s = STATUS[status]
  return (
    <span className={cn(pill, s.cls, className)}>
      {status === "live" && (
        <span aria-hidden="true" className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-orange opacity-60 motion-reduce:hidden" />
          <span className="relative size-2 rounded-full bg-orange" />
        </span>
      )}
      {status === "upcoming" && <CalendarClock aria-hidden="true" className="size-3.5" />}
      {status === "ended" && <CheckCheck aria-hidden="true" className="size-3.5" />}
      {status === "registration" && <ClipboardPen aria-hidden="true" className="size-3.5" />}
      {s.label}
    </span>
  )
}
