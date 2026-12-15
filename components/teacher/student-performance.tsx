"use client"

import Link from "next/link"
import dynamic from "next/dynamic"
import { useParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { BarChart3 } from "lucide-react"
import { EmptyState, ErrorState, MasteryBadge, PageSkeleton, Ruler } from "@/components/brand"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { attemptAccuracy } from "@/components/exam/shared"
import { PageHeader } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, formatBnDate, formatBnDuration, toBnDigits } from "@/lib/bn"
import { masteryFromAccuracy } from "@/lib/mastery"
import { initials } from "@/lib/utils"

const ProgressLineChart = dynamic(() => import("@/components/charts/progress-line-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full" />,
})

/** Page 32: one student's performance, for their teacher. */
export function StudentPerformanceView() {
  const { id } = useParams<{ id: string }>()
  const q = useQuery({ queryKey: qk.teacher.student(id), queryFn: () => api.teacher.student(id) })

  if (q.isPending) return <PageSkeleton />
  if (q.isError) return <ErrorState title={q.error.message} onRetry={() => q.refetch()} />
  const { student, batchNames, report: r, attempts } = q.data
  const chapterName = (cid?: string) => r.chapters.find((c) => c.id === cid)?.name ?? ""
  const weak = r.topics
    .filter((t) => t.accuracy !== null && t.accuracy < 0.6 && t.answered >= 2)
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))
    .slice(0, 5)
  const tested = r.chapters.filter((c) => c.accuracy !== null)

  return (
    <div className="space-y-8">
      <PageHeader back={{ href: "/teacher/exams", label: "পরীক্ষা" }} title="শিক্ষার্থীর অগ্রগতি" />

      <div className="card-brand flex flex-wrap items-center gap-4 p-5">
        <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-ink font-heading text-lg font-bold text-white">
          {initials(student.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-xl font-bold">{student.name}</p>
          <p className="text-sm text-ink-2">
            {[student.institution, student.level?.toUpperCase(), batchNames.join(", ")].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>

      {r.overall.testsTaken === 0 ? (
        <div className="card-brand">
          <EmptyState title="এই শিক্ষার্থী এখনো কোনো পরীক্ষা দেয়নি" />
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { k: "সামগ্রিক নির্ভুলতা", v: r.overall.accuracy === null ? "—" : bnPercent(r.overall.accuracy) },
              { k: "মোট পরীক্ষা", v: toBnDigits(r.overall.testsTaken) },
              { k: "উত্তর দেওয়া প্রশ্ন", v: toBnDigits(r.overall.answered) },
              { k: "প্রশ্নপ্রতি গড় সময়", v: formatBnDuration(r.overall.avgTimeSec) },
            ].map((t) => (
              <div key={t.k} className="card-brand space-y-1 p-5">
                <dt className="text-sm text-ink-2">{t.k}</dt>
                <dd className="num text-2xl font-extrabold">{t.v}</dd>
              </div>
            ))}
          </dl>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section aria-labelledby="sp-chapters" className="card-brand space-y-3 p-5">
              <h2 id="sp-chapters" className="text-h3">
                অধ্যায় অনুযায়ী
              </h2>
              <ul className="space-y-4">
                {tested.map((c) => (
                  <li key={c.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-heading font-semibold">{c.name}</span>
                      <span className="flex items-center gap-2">
                        <span className="num text-sm font-bold">{bnPercent(c.accuracy ?? 0)}</span>
                        <MasteryBadge level={masteryFromAccuracy(c.accuracy ?? 0)} />
                      </span>
                    </div>
                    <Ruler size="sm" decorative value={c.accuracy ?? 0} majors={5} minorPerGap={1} />
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="sp-weak" className="card-brand space-y-3 p-5">
              <h2 id="sp-weak" className="text-h3">
                দুর্বল টপিক
              </h2>
              {weak.length === 0 ? (
                <EmptyState compact title="দুর্বল টপিক নেই" />
              ) : (
                <ol className="divide-y divide-al-2">
                  {weak.map((t, i) => (
                    <li key={t.id} className="flex items-center gap-3 py-3">
                      <span className="num flex size-7 items-center justify-center rounded-full bg-danger-tint text-xs font-bold text-danger">{toBnDigits(i + 1)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-heading font-semibold">{t.name}</span>
                        <span className="block truncate text-xs text-ink-2">{chapterName(t.parentId)}</span>
                      </span>
                      <span className="num text-sm font-bold text-danger">{bnPercent(t.accuracy ?? 0)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          <section aria-labelledby="sp-trend" className="card-brand space-y-3 p-5">
            <h2 id="sp-trend" className="text-h3">
              সময়ের সাথে নির্ভুলতা
            </h2>
            {r.timeline.length < 2 ? <EmptyState compact title="আরও পরীক্ষা দিলে রেখাটা দেখা যাবে" /> : <ProgressLineChart points={r.timeline} />}
          </section>

          <section aria-labelledby="sp-history" className="space-y-3">
            <h2 id="sp-history" className="text-h3">
              পরীক্ষার ইতিহাস
            </h2>
            <div className="card-brand overflow-hidden">
              <Table>
                <caption className="sr-only">পরীক্ষার ইতিহাস</caption>
                <TableHeader>
                  <TableRow>
                    <TableHead>পরীক্ষা</TableHead>
                    <TableHead>তারিখ</TableHead>
                    <TableHead className="text-right">নম্বর</TableHead>
                    <TableHead className="text-right">নির্ভুলতা</TableHead>
                    <TableHead>
                      <span className="sr-only">রিপোর্ট</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attempts.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="max-w-64 whitespace-normal">
                        <span className="block font-heading font-semibold">{a.exam.title}</span>
                        <span className="text-xs text-ink-2">{a.exam.type === "live" ? `লাইভ${a.rank ? ` · র‍্যাংক ${toBnDigits(a.rank)}` : ""}` : "প্র্যাকটিস"}</span>
                      </TableCell>
                      <TableCell className="text-sm">{formatBnDate(a.submittedAt, { year: false })}</TableCell>
                      <TableCell className="num text-right font-bold">
                        {toBnDigits(a.score)}/{toBnDigits(a.totalMarks)}
                      </TableCell>
                      <TableCell className="num text-right">{bnPercent(attemptAccuracy(a))}</TableCell>
                      <TableCell>
                        {a.exam.type === "live" && (
                          <Link href={`/teacher/exams/${a.examId}/report`} aria-label={`${a.exam.title}: রিপোর্ট`} className="inline-flex size-9 items-center justify-center rounded-btn hover:bg-ink/5">
                            <BarChart3 aria-hidden="true" className="size-4" />
                          </Link>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
