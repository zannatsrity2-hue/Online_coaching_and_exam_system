import * as React from "react"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { cn } from "@/lib/utils"

type PageHeaderProps = {
  title: React.ReactNode
  lead?: React.ReactNode
  back?: { href: string; label: string }
  actions?: React.ReactNode
  className?: string
}

/** Title block for logged-in pages: optional back link, h1, lead text and actions on the right. */
export function PageHeader({ title, lead, back, actions, className }: PageHeaderProps) {
  return (
    <header className={cn("mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8", className)}>
      <div className="min-w-0 space-y-1.5">
        {back && (
          <Link
            href={back.href}
            className="inline-flex min-h-9 items-center gap-1 rounded-sm font-heading text-sm font-semibold text-ink-2 hover:text-ink"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
            {back.label}
          </Link>
        )}
        <h1 className="text-h2">{title}</h1>
        {lead && <p className="text-[15px] text-ink-2">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  )
}

/** Standard width and padding for student pages. */
export function StudentPage({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("container-site py-6 md:py-8", className)}>{children}</div>
}
