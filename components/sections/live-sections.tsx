"use client"

import * as React from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Trophy } from "lucide-react"
import {
  CardGridSkeleton,
  EmptyState,
  ErrorState,
  ListSkeleton,
  SegTabs,
} from "@/components/brand"
import { Button } from "@/components/ui/button"
import { SectionHeading } from "./section-heading"
import { LiveExamCard } from "@/components/exam/live-exam-card"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, toBnDigits } from "@/lib/bn"
import { cn, initials } from "@/lib/utils"
import type { LeaderboardPeriod } from "@/types/leaderboard"

/* ------------------------------------------------------------------ */
/* Upcoming live exams                                                  */
/* ------------------------------------------------------------------ */
export function LiveExamsSection() {
  const q = useQuery({ queryKey: qk.exams.list({ type: "live" }), queryFn: () => api.exams.list({ type: "live" }) })
  const upcoming = (q.data ?? [])
    .filter((e) => e.status !== "ended")
    .sort((a, b) => Number(b.status === "live") - Number(a.status === "live") || (a.start ?? "").localeCompare(b.start ?? ""))
    .slice(0, 3)

  return (
    <section id="live-exams" aria-labelledby="live-title" className="container-site section-y scroll-mt-4">
      <SectionHeading
        id="live-title"
        eyebrow="লাইভ পরীক্ষা"
        title="সবার সাথে একই সময়ে, একই প্রশ্নে"
        lead="লাইভ পরীক্ষায় অংশ নিলে ব্যাচের মধ্যে নিজের অবস্থান জানতে পারবে।"
        action={
          <Button asChild variant="outline">
            <Link href="/live-exams">সব লাইভ পরীক্ষা</Link>
          </Button>
        }
      />
      {q.isPending ? (
        <CardGridSkeleton count={3} />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState compact onRetry={() => q.refetch()} />
        </div>
      ) : upcoming.length === 0 ? (
        <div className="card-brand">
          <EmptyState compact title="এই মুহূর্তে কোনো লাইভ পরীক্ষা নির্ধারিত নেই" description="নতুন পরীক্ষা যোগ হলে এখানে দেখা যাবে।" />
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((e) => (
            <LiveExamCard key={e.id} exam={e} />
          ))}
        </ul>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Leaderboard preview: top 5                                           */
/* ------------------------------------------------------------------ */
const PERIODS = [
  { value: "daily", label: "দৈনিক" },
  { value: "weekly", label: "সাপ্তাহিক" },
  { value: "monthly", label: "মাসিক" },
] as const

export function LeaderboardPreview() {
  const [period, setPeriod] = React.useState<LeaderboardPeriod>("weekly")
  const q = useQuery({ queryKey: qk.leaderboard(period), queryFn: () => api.leaderboard.get(period) })
  const top = q.data?.entries.slice(0, 5) ?? []

  return (
    <section id="leaderboard" aria-labelledby="lb-title" className="scroll-mt-4 bg-al-2/60">
      <div className="container-site section-y grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-start">
        <div>
          <SectionHeading
            id="lb-title"
            eyebrow="লিডারবোর্ড"
            title="কে এগিয়ে আছে?"
            lead="নির্ভুল উত্তর আর নিয়মিত পরীক্ষা, দুটো মিলেই র‍্যাংক। পুরো তালিকা আর নিজের অবস্থান দেখতে লগইন করো।"
            className="mb-6"
          />
          <Button asChild variant="dark">
            <Link href="/leaderboard">
              পুরো লিডারবোর্ড দেখো <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="space-y-4">
          <SegTabs aria-label="সময়কাল" items={PERIODS} value={period} onValueChange={setPeriod} panelIdPrefix="lb" />
          <div id={`lb-${period}`} role="tabpanel" aria-labelledby={`lb-tab-${period}`}>
            {q.isPending ? (
              <ListSkeleton rows={5} />
            ) : q.isError ? (
              <div className="card-brand">
                <ErrorState compact onRetry={() => q.refetch()} />
              </div>
            ) : top.length === 0 ? (
              <div className="card-brand">
                <EmptyState compact title="এখনো কেউ র‍্যাংকে আসেনি" description="প্রথম পরীক্ষাটা দিয়ে তুমিই শুরু করো।" />
              </div>
            ) : (
              <ol className="card-brand divide-y divide-al-2">
                {top.map((e) => (
                  <li key={e.userId} className="flex items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
                    <span
                      className={cn(
                        "num flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                        e.rank === 1 ? "bg-orange text-white" : e.rank <= 3 ? "bg-ink text-white" : "bg-al-0 text-ink-2"
                      )}
                    >
                      <span className="sr-only">র‍্যাংক </span>
                      {toBnDigits(e.rank)}
                    </span>
                    <span aria-hidden="true" className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-al-2 font-heading text-xs font-bold sm:flex">
                      {initials(e.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-heading font-semibold">{e.name}</span>
                      <span className="block truncate text-xs text-ink-2">{e.institution}</span>
                    </span>
                    <span className="text-right">
                      <span className="num block font-bold">
                        {toBnDigits(e.score)}
                        {e.rank === 1 && <Trophy aria-hidden="true" className="ml-1 inline size-4 text-orange" />}
                      </span>
                      <span className="text-xs text-ink-2">নির্ভুলতা {bnPercent(e.accuracy)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
