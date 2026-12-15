"use client"

import * as React from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import { useQuery } from "@tanstack/react-query"
import { ChevronRight } from "lucide-react"
import { EmptyState, ErrorState, MasteryBadge, PageSkeleton, Ruler } from "@/components/brand"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/providers"
import { PageHeader, StudentPage } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, formatBnDate, formatBnDuration, toBnDigits } from "@/lib/bn"
import { masteryFromAccuracy } from "@/lib/mastery"
import { cn } from "@/lib/utils"
import type { ProgressReport, ProgressStat } from "@/types/progress"

const ProgressLineChart = dynamic(() => import("@/components/charts/progress-line-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full" />,
})

/* ------------------------------------------------------------------ */
/* Drill-down: subject → chapter → topic                               */
/* ------------------------------------------------------------------ */
function StatRow({ s, onOpen, openLabel }: { s: ProgressStat; onOpen?: () => void; openLabel?: string }) {
  const content = (
    <>
      <span className="min-w-0 flex-1 space-y-1.5">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-heading font-semibold">{s.name}</span>
          <span className={cn("num text-sm font-bold", s.accuracy === null && "font-normal text-ink-2")}>
            {s.accuracy === null ? "এখনো হিসাব নেই" : bnPercent(s.accuracy)}
          </span>
        </span>
        {s.accuracy !== null && (
          <>
            <Ruler size="sm" decorative value={s.accuracy} majors={5} minorPerGap={1} />
            <span className="block text-xs text-ink-2">
              {toBnDigits(s.correct)}/{toBnDigits(s.answered)} সঠিক · {toBnDigits(s.testsTaken)}টি পরীক্ষা · প্রশ্নপ্রতি{" "}
              {formatBnDuration(s.avgTimeSec)}
            </span>
          </>
        )}
      </span>
      {onOpen && <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-2" />}
    </>
  )
  if (!onOpen) return <div className="flex items-center gap-3 px-5 py-4">{content}</div>
  return (
    <button type="button" onClick={onOpen} aria-label={openLabel} className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-al-0">
      {content}
    </button>
  )
}

function DrillDown({ report, subjectIds }: { report: ProgressReport; subjectIds: string[] }) {
  const [subjectId, setSubjectId] = React.useState<string | null>(null)
  const [chapterId, setChapterId] = React.useState<string | null>(null)
  const subject = report.subjects.find((s) => s.id === subjectId)
  const chapter = report.chapters.find((c) => c.id === chapterId)
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const [moved, setMoved] = React.useState(false)
  React.useEffect(() => {
    if (moved) headingRef.current?.focus()
  }, [subjectId, chapterId, moved])

  const go = (s: string | null, c: string | null) => {
    setMoved(true)
    setSubjectId(s)
    setChapterId(c)
  }

  const rows = chapter
    ? report.topics.filter((t) => t.parentId === chapter.id)
    : subject
      ? report.chapters.filter((c) => c.parentId === subject.id)
      : report.subjects.filter((s) => subjectIds.includes(s.id))
  // Tested first, then by accuracy (weakest first) so the eye lands on what needs work.
  const sorted = [...rows].sort((a, b) =>
    a.accuracy === null ? 1 : b.accuracy === null ? -1 : a.accuracy - b.accuracy
  )

  return (
    <section aria-labelledby="drill-title" className="card-brand overflow-hidden">
      <div className="space-y-2 border-b border-al-2 px-5 py-4">
        <nav aria-label="অবস্থান">
          <ol className="flex flex-wrap items-center gap-1 text-sm">
            <li>
              <button type="button" onClick={() => go(null, null)} className={cn("rounded-sm font-semibold", subject ? "text-orange-text hover:underline" : "text-ink")} aria-current={!subject ? "page" : undefined}>
                সব বিষয়
              </button>
            </li>
            {subject && (
              <>
                <ChevronRight aria-hidden="true" className="size-4 text-ink-2" />
                <li>
                  <button type="button" onClick={() => go(subject.id, null)} className={cn("rounded-sm font-semibold", chapter ? "text-orange-text hover:underline" : "text-ink")} aria-current={!chapter ? "page" : undefined}>
                    {subject.name}
                  </button>
                </li>
              </>
            )}
            {chapter && (
              <>
                <ChevronRight aria-hidden="true" className="size-4 text-ink-2" />
                <li className="font-semibold" aria-current="page">
                  {chapter.name}
                </li>
              </>
            )}
          </ol>
        </nav>
        <h2 id="drill-title" ref={headingRef} tabIndex={-1} className="text-h3 outline-none">
          {chapter ? "টপিক অনুযায়ী" : subject ? "অধ্যায় অনুযায়ী" : "বিষয় অনুযায়ী"} নির্ভুলতা
        </h2>
      </div>
      {sorted.length === 0 ? (
        <EmptyState compact title="এখানে এখনো কিছু নেই" />
      ) : (
        <ul className="divide-y divide-al-2">
          {sorted.map((s) => (
            <li key={s.id}>
              {chapter ? (
                <StatRow s={s} />
              ) : (
                <StatRow
                  s={s}
                  onOpen={() => (subject ? go(subject.id, s.id) : go(s.id, null))}
                  openLabel={`${s.name}: ${subject ? "টপিক দেখো" : "অধ্যায় দেখো"}`}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {chapter && (
        <div className="border-t border-al-2 px-5 py-3">
          <Button asChild variant="ghost" size="sm">
            <Link href={`/chapters/${chapter.id}`}>
              অধ্যায়ের পেজে যাও <ChevronRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Page 16                                                              */
/* ------------------------------------------------------------------ */
export function ProgressView() {
  const { user } = useAuth()
  const level = user?.level ?? "ssc"
  const report = useQuery({ queryKey: qk.progress.report, queryFn: api.progress.report })
  const subjects = useQuery({ queryKey: qk.syllabus.subjects(level), queryFn: () => api.syllabus.subjects(level) })

  if (report.isPending || subjects.isPending) {
    return (
      <StudentPage>
        <PageSkeleton />
      </StudentPage>
    )
  }
  if (report.isError || subjects.isError) {
    return (
      <StudentPage>
        <div className="card-brand">
          <ErrorState
            onRetry={() => {
              void report.refetch()
              void subjects.refetch()
            }}
          />
        </div>
      </StudentPage>
    )
  }

  const r = report.data
  const subjectIds = subjects.data.map((s) => s.id)
  const levelChapters = r.chapters.filter((c) => c.parentId && subjectIds.includes(c.parentId))
  const weak = r.topics
    .filter((t) => t.accuracy !== null && t.accuracy < 0.6 && t.answered >= 2)
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))
    .slice(0, 5)
  const timed = levelChapters.filter((c) => c.answered > 0).sort((a, b) => b.avgTimeSec - a.avgTimeSec)
  const maxTime = Math.max(1, ...timed.map((c) => c.avgTimeSec))
  const chapterName = (id?: string) => r.chapters.find((c) => c.id === id)?.name ?? ""

  if (r.overall.testsTaken === 0) {
    return (
      <StudentPage>
        <PageHeader title="অগ্রগতি" />
        <div className="card-brand">
          <EmptyState
            title="এখনো কোনো পরীক্ষা দাওনি"
            description="প্রথম টেস্ট দিলেই এখানে বিষয়, অধ্যায় আর টপিক ধরে হিসাব দেখা যাবে।"
            action={
              <Button asChild>
                <Link href="/subjects">টেস্ট দাও</Link>
              </Button>
            }
          />
        </div>
      </StudentPage>
    )
  }

  const tiles = [
    { label: "সামগ্রিক নির্ভুলতা", value: r.overall.accuracy === null ? "—" : bnPercent(r.overall.accuracy) },
    { label: "মোট পরীক্ষা", value: toBnDigits(r.overall.testsTaken) },
    { label: "উত্তর দেওয়া প্রশ্ন", value: toBnDigits(r.overall.answered) },
    { label: "প্রশ্নপ্রতি গড় সময়", value: formatBnDuration(r.overall.avgTimeSec) },
  ]

  return (
    <StudentPage className="space-y-8">
      <PageHeader title="অগ্রগতি" lead="বিষয় থেকে অধ্যায়, অধ্যায় থেকে টপিক: কোথায় কত শতাংশ ঠিক হচ্ছে।" />

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="card-brand space-y-1 p-5">
            <dt className="text-sm text-ink-2">{t.label}</dt>
            <dd className="num text-2xl font-extrabold sm:text-3xl">{t.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.3fr_1fr]">
        <DrillDown report={r} subjectIds={subjectIds} />

        <section aria-labelledby="weak-title" className="space-y-3">
          <h2 id="weak-title" className="text-h3">
            দুর্বল টপিক
          </h2>
          {weak.length === 0 ? (
            <div className="card-brand">
              <EmptyState compact title="দুর্বল টপিক নেই" description="৬০%-এর নিচে থাকা টপিক এখানে দেখাবে।" />
            </div>
          ) : (
            <ol className="card-brand divide-y divide-al-2">
              {weak.map((t, i) => (
                <li key={t.id}>
                  <Link href={`/chapters/${t.parentId}`} className="flex items-center gap-3 px-5 py-4 hover:bg-al-0">
                    <span className="num flex size-8 shrink-0 items-center justify-center rounded-full bg-danger-tint text-sm font-bold text-danger">
                      {toBnDigits(i + 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-heading font-semibold">{t.name}</span>
                      <span className="block truncate text-xs text-ink-2">{chapterName(t.parentId)}</span>
                    </span>
                    <span className="num text-sm font-bold text-danger">{bnPercent(t.accuracy ?? 0)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section aria-labelledby="trend-title" className="card-brand space-y-4 p-5 sm:p-6">
        <div>
          <h2 id="trend-title" className="text-h3">
            সময়ের সাথে নির্ভুলতা
          </h2>
          <p className="text-sm text-ink-2">যেদিন পরীক্ষা দিয়েছো, সেদিনের মোট নির্ভুলতা। বিন্দুর উপর রাখলে বিস্তারিত।</p>
        </div>
        {r.timeline.length < 2 ? (
          <EmptyState compact title="আরও কয়েকদিন পরীক্ষা দিলে রেখাটা দেখা যাবে" />
        ) : (
          <>
            <ProgressLineChart points={r.timeline} />
            <details className="text-sm">
              <summary className="w-fit cursor-pointer rounded-sm font-semibold text-ink-2 hover:text-ink">টেবিলে দেখো</summary>
              <table className="mt-3 w-full text-left">
                <caption className="sr-only">দিনভিত্তিক নির্ভুলতা</caption>
                <thead className="text-ink-2">
                  <tr>
                    <th className="py-1.5 font-semibold">তারিখ</th>
                    <th className="py-1.5 text-right font-semibold">পরীক্ষা</th>
                    <th className="py-1.5 text-right font-semibold">উত্তর</th>
                    <th className="py-1.5 text-right font-semibold">নির্ভুলতা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-al-2">
                  {r.timeline.map((p) => (
                    <tr key={p.date}>
                      <td className="py-1.5">{formatBnDate(p.date + "T12:00:00+06:00")}</td>
                      <td className="num py-1.5 text-right">{toBnDigits(p.tests)}</td>
                      <td className="num py-1.5 text-right">{toBnDigits(p.answered)}</td>
                      <td className="num py-1.5 text-right">{bnPercent(p.accuracy)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </section>

      <section aria-labelledby="time-title" className="card-brand space-y-4 p-5 sm:p-6">
        <div>
          <h2 id="time-title" className="text-h3">
            প্রশ্নপ্রতি সময়
          </h2>
          <p className="text-sm text-ink-2">কোন অধ্যায়ে প্রতিটি প্রশ্নে গড়ে কত সময় লাগছে। বেশি সময় মানে আরও অনুশীলন দরকার হতে পারে।</p>
        </div>
        {timed.length === 0 ? (
          <EmptyState compact title="এখনো হিসাব নেই" />
        ) : (
          <ul className="space-y-3">
            {timed.map((c) => (
              <li key={c.id} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[minmax(0,14rem)_1fr_auto]">
                <span className="truncate">{c.name}</span>
                <span aria-hidden="true" className="h-5 rounded-r-[4px] bg-ink" style={{ width: `${(c.avgTimeSec / maxTime) * 100}%` }} />
                <span className="num font-semibold">{formatBnDuration(c.avgTimeSec)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="mastery-title" className="space-y-4">
        <div>
          <h2 id="mastery-title" className="text-h3">
            সব অধ্যায়ের অবস্থা
          </h2>
          <p className="text-sm text-ink-2">শক্তিশালী ৮০%+, মাঝারি ৫০–৭৯%, দুর্বল ৫০%-এর নিচে।</p>
        </div>
        {subjects.data.map((s) => {
          const chapters = r.chapters.filter((c) => c.parentId === s.id)
          if (!chapters.length) return null
          return (
            <div key={s.id} className="space-y-2">
              <h3 className="font-heading font-bold">{s.name}</h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {chapters.map((c, i) => (
                  <li key={c.id}>
                    <Link href={`/chapters/${c.id}`} className="card-brand card-hover flex h-full items-center justify-between gap-2 px-4 py-3">
                      <span className="min-w-0">
                        <span className="num text-xs text-ink-2">অধ্যায় {toBnDigits(i + 1)}</span>
                        <span className="block truncate font-heading text-sm font-semibold">{c.name}</span>
                      </span>
                      {c.accuracy === null ? (
                        <span className="shrink-0 text-xs text-ink-2">পরীক্ষা হয়নি</span>
                      ) : (
                        <MasteryBadge level={masteryFromAccuracy(c.accuracy)} className="shrink-0" />
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </section>
    </StudentPage>
  )
}
