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
  SubjectIcon,
} from "@/components/brand"
import { Button } from "@/components/ui/button"
import { SectionHeading } from "./section-heading"
import { LiveExamCard } from "@/components/exam/live-exam-card"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, toBnDigits } from "@/lib/bn"
import { cn, initials } from "@/lib/utils"
import type { Level } from "@/types/syllabus"
import type { LeaderboardPeriod } from "@/types/leaderboard"

const LEVELS = [
  { value: "ssc", label: "SSC" },
  { value: "hsc", label: "HSC" },
] as const

/* ------------------------------------------------------------------ */
/* Level selector + subject cards + free-test CTA                       */
/* ------------------------------------------------------------------ */
export function SubjectsSection() {
  const [level, setLevel] = React.useState<Level>("ssc")
  const q = useQuery({ queryKey: qk.syllabus.subjects(level), queryFn: () => api.syllabus.subjects(level) })

  return (
    <section id="subjects" aria-labelledby="subjects-title" className="scroll-mt-4 bg-al-2/60">
      <div className="container-site section-y">
        <SectionHeading
          id="subjects-title"
          eyebrow="বিষয়ভিত্তিক টেস্ট"
          title="তোমার স্তর বেছে নাও"
          lead="প্রতিটি বিষয়ের অধ্যায় ধরে কুইক টেস্ট, পূর্ণ অধ্যায় টেস্ট আর বোর্ড প্রশ্ন।"
          action={<SegTabs aria-label="স্তর" items={LEVELS} value={level} onValueChange={setLevel} panelIdPrefix="subjects" />}
        />
        <div id={`subjects-${level}`} role="tabpanel" aria-labelledby={`subjects-tab-${level}`}>
          {q.isPending ? (
            <CardGridSkeleton count={6} />
          ) : q.isError ? (
            <div className="card-brand">
              <ErrorState compact onRetry={() => q.refetch()} />
            </div>
          ) : q.data.length === 0 ? (
            <div className="card-brand">
              <EmptyState compact title="এই স্তরের বিষয় শীঘ্রই যোগ হবে" />
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {q.data.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/subjects/${s.id}`}
                    className="group card-brand card-hover flex h-full items-center gap-4 p-5"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-al-0 text-ink shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                      <SubjectIcon name={s.icon} className="size-6" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-heading text-lg leading-snug font-bold">{s.name}</span>
                      <span className="text-sm text-ink-2">
                        <span className="num">{toBnDigits(s.chapterCount)}</span>টি অধ্যায়
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 font-heading text-sm font-semibold text-orange-text">
                      <span className="hidden sm:inline">টেস্ট শুরু করো</span>
                      <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card-brand mt-8 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-heading text-xl font-bold">কোথা থেকে শুরু করবে বুঝতে পারছো না?</p>
            <p className="text-[15px] text-ink-2">রেজিস্টার করে একটা ফ্রি মডেল টেস্ট দাও, ফলাফলই দেখিয়ে দেবে।</p>
          </div>
          <Button asChild variant="orange" className="shrink-0">
            <Link href="/register">
              ফ্রি মডেল টেস্ট দাও <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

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
