import * as React from "react"
import { AlertTriangle, RotateCcw } from "lucide-react"
import { GearDecor } from "./gear-decor"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

type StateProps = {
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
  /** Tighter padding when shown inside a card. */
  compact?: boolean
}

/** Nothing to show yet. Gear decoration + title + optional next step. */
export function EmptyState({ title, description, action, className, compact }: StateProps) {
  return (
    <div className={cn("flex flex-col items-center text-center", compact ? "gap-3 py-8" : "gap-4 py-14", className)}>
      <span className="relative inline-flex">
        <GearDecor size={compact ? 52 : 72} teeth={14} tone="steel" spin />
        <GearDecor size={compact ? 26 : 36} teeth={10} tone="orange" spin reverse className="absolute -right-3 -bottom-1" />
      </span>
      <div className="max-w-sm space-y-1.5">
        <h3 className="font-heading text-lg font-bold text-ink">{title}</h3>
        {description && <p className="text-[15px] text-ink-2">{description}</p>}
      </div>
      {action}
    </div>
  )
}

/** Data failed to load. Always offers a retry when `onRetry` is given. */
export function ErrorState({
  title = "তথ্য আনতে সমস্যা হয়েছে",
  description = "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করো।",
  onRetry,
  className,
  compact,
}: Partial<StateProps> & { onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center text-center", compact ? "gap-3 py-8" : "gap-4 py-14", className)}
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-danger-tint text-danger">
        <AlertTriangle aria-hidden="true" className="size-6" />
      </span>
      <div className="max-w-sm space-y-1.5">
        <h3 className="font-heading text-lg font-bold text-ink">{title}</h3>
        <p className="text-[15px] text-ink-2">{description}</p>
      </div>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          আবার চেষ্টা করো
        </Button>
      )}
    </div>
  )
}

/* ---------- Page-level skeleton patterns ---------- */

export function CardSkeleton({ className, lines = 3 }: { className?: string; lines?: number }) {
  return (
    <div className={cn("card-brand space-y-3 p-5", className)} aria-hidden="true">
      <Skeleton className="h-5 w-2/5" />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-3.5", i === lines - 1 ? "w-3/5" : "w-full")} />
      ))}
    </div>
  )
}

export function CardGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  )
}

export function ListSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("card-brand divide-y divide-al-2", className)} aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-4">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-8 w-16" />
        </div>
      ))}
    </div>
  )
}

export function TableSkeleton({ rows = 6, cols = 4, className }: { rows?: number; cols?: number; className?: string }) {
  return (
    <div className={cn("card-brand overflow-hidden", className)} aria-hidden="true">
      <div className="flex gap-4 border-b border-al-2 bg-al-0 p-3">
        {Array.from({ length: cols }, (_, i) => (
          <Skeleton key={i} className="h-4 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-4 border-b border-al-2 p-3 last:border-0">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}

export function StatRowSkeleton({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-3", className)} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card-brand space-y-3 p-5">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      ))}
    </div>
  )
}

/** Generic page skeleton: heading, a stat row and a card grid. Announced once for screen readers. */
export function PageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-6", className)} role="status">
      <span className="sr-only">লোড হচ্ছে…</span>
      <div className="space-y-2" aria-hidden="true">
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <StatRowSkeleton />
      <CardGridSkeleton count={3} />
    </div>
  )
}
