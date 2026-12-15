"use client"

import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { Crown, Medal } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton, SegTabs } from "@/components/brand"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAuth } from "@/components/providers"
import { PageHeader, StudentPage } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, toBnDigits } from "@/lib/bn"
import { cn, initials } from "@/lib/utils"
import type { LeaderboardEntry, LeaderboardPeriod } from "@/types/leaderboard"

const PERIODS = [
  { value: "daily", label: "দৈনিক" },
  { value: "weekly", label: "সাপ্তাহিক" },
  { value: "monthly", label: "মাসিক" },
] as const

function Podium({ top }: { top: LeaderboardEntry[] }) {
  // Visual order 2 · 1 · 3; reading order (DOM) stays 1 · 2 · 3.
  const place = (rank: number) => (rank === 1 ? "order-2" : rank === 2 ? "order-1" : "order-3")
  const height = (rank: number) => (rank === 1 ? "h-28 sm:h-36" : rank === 2 ? "h-20 sm:h-28" : "h-16 sm:h-20")
  return (
    <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="সেরা তিন">
      {top.map((e) => (
        <li key={e.userId} className={cn("flex min-w-0 flex-col items-center gap-2 text-center", place(e.rank))}>
          <span
            aria-hidden="true"
            className={cn(
              "flex items-center justify-center rounded-full font-heading font-bold",
              e.rank === 1 ? "size-16 bg-orange text-white sm:size-20 sm:text-xl" : "size-12 bg-ink text-white sm:size-14"
            )}
          >
            {initials(e.name)}
          </span>
          <span className="w-full min-w-0">
            <span className="block truncate font-heading text-sm font-semibold sm:text-base">{e.name}</span>
            <span className="num block text-sm font-bold">{toBnDigits(e.score)}</span>
          </span>
          <span
            className={cn(
              "flex w-full flex-col items-center justify-start gap-1 rounded-t-[10px] pt-3",
              height(e.rank),
              e.rank === 1 ? "bg-orange text-white" : "bg-surface text-ink shadow-card"
            )}
          >
            {e.rank === 1 ? <Crown aria-hidden="true" className="size-5" /> : <Medal aria-hidden="true" className="size-5 text-ink-2" />}
            <span className="num text-lg font-extrabold">
              <span className="sr-only">র‍্যাংক </span>
              {toBnDigits(e.rank)}
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}

function Row({ e, me }: { e: LeaderboardEntry; me?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3 px-4 py-3 sm:px-5", me && "bg-orange-tint")}>
      <span className="num w-8 shrink-0 text-center font-bold text-ink-2">{toBnDigits(e.rank)}</span>
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-al-2 font-heading text-xs font-bold">
        {initials(e.name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-heading font-semibold">
          {e.name}
          {me && <span className="ml-2 rounded-full bg-orange-text px-2 py-0.5 text-[11px] text-white">তুমি</span>}
        </span>
        <span className="block truncate text-xs text-ink-2">{e.institution}</span>
      </span>
      <span className="text-right">
        <span className="num block font-bold">{toBnDigits(e.score)}</span>
        <span className="text-xs text-ink-2">নির্ভুলতা {bnPercent(e.accuracy)}</span>
      </span>
    </div>
  )
}

/** Page 18: Leaderboard. Podium for the top 3, list to 10, and the student's own row pinned. */
export function LeaderboardView() {
  const { user } = useAuth()
  const level = user?.level ?? "ssc"
  const [period, setPeriod] = React.useState<LeaderboardPeriod>("weekly")
  const [batch, setBatch] = React.useState("all")
  const [subject, setSubject] = React.useState("all")
  const filters = { batchId: batch === "all" ? undefined : batch, subjectId: subject === "all" ? undefined : subject }
  const lb = useQuery({ queryKey: qk.leaderboard(period, filters), queryFn: () => api.leaderboard.get(period, filters) })
  const batches = useQuery({ queryKey: qk.myBatches, queryFn: api.batches.mine })
  const subjects = useQuery({ queryKey: qk.syllabus.subjects(level), queryFn: () => api.syllabus.subjects(level) })

  const entries = lb.data?.entries ?? []
  const me = lb.data?.me
  const top10 = entries.slice(0, 10)
  const meInTop = me && top10.some((e) => e.userId === me.userId)

  return (
    <StudentPage className="max-w-4xl">
      <PageHeader
        title="লিডারবোর্ড"
        lead="নির্ভুল উত্তর আর নিয়মিত পরীক্ষা মিলিয়ে স্কোর।"
        actions={<SegTabs aria-label="সময়কাল" items={PERIODS} value={period} onValueChange={setPeriod} panelIdPrefix="lbp" />}
      />

      <div className="mb-6 flex flex-wrap gap-3">
        <label htmlFor="lb-batch" className="sr-only">
          ব্যাচ
        </label>
        <Select value={batch} onValueChange={setBatch}>
          <SelectTrigger id="lb-batch" size="sm" className="w-52 max-w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব ব্যাচ</SelectItem>
            {batches.data?.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label htmlFor="lb-subject" className="sr-only">
          বিষয়
        </label>
        <Select value={subject} onValueChange={setSubject}>
          <SelectTrigger id="lb-subject" size="sm" className="w-52 max-w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব বিষয়</SelectItem>
            {subjects.data?.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div id={`lbp-${period}`} role="tabpanel" aria-labelledby={`lbp-tab-${period}`} className="space-y-6">
        {lb.isPending ? (
          <ListSkeleton rows={6} />
        ) : lb.isError ? (
          <div className="card-brand">
            <ErrorState onRetry={() => lb.refetch()} />
          </div>
        ) : entries.length === 0 ? (
          <div className="card-brand">
            <EmptyState title="এই সময়ে কেউ র‍্যাংকে আসেনি" />
          </div>
        ) : (
          <>
            <Podium top={entries.slice(0, 3)} />
            <ol start={4} className="card-brand divide-y divide-al-2 overflow-hidden">
              {top10.slice(3).map((e) => (
                <li key={e.userId}>
                  <Row e={e} me={e.userId === me?.userId} />
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      {me && !meInTop && !lb.isPending && (
        <div className="sticky bottom-20 z-20 mt-6 lg:bottom-4">
          <p className="mb-1 font-heading text-sm font-semibold text-ink-2">তোমার অবস্থান</p>
          <div className="card-brand overflow-hidden shadow-[0_8px_24px_rgb(17_18_20/0.12),inset_0_0_0_1px_var(--color-peach)]">
            <Row e={me} me />
          </div>
        </div>
      )}
    </StudentPage>
  )
}
