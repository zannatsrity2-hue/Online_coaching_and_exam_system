"use client"

import Link from "next/link"
import dynamic from "next/dynamic"
import { useParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, Download } from "lucide-react"
import { EmptyState, ErrorState, PageSkeleton } from "@/components/brand"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { MathText } from "@/components/exam/math-text"
import { attemptAccuracy } from "@/components/exam/shared"
import { PageHeader } from "@/components/layout/page-header"
import { QuestionPreview } from "./question-bank"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, formatBnDateTime, formatBnDuration, toBnDigits } from "@/lib/bn"
import { downloadCsv } from "@/lib/import-table"
import { cn } from "@/lib/utils"
import type { ExamReport } from "@/types/teacher"

const ScoreDistributionChart = dynamic(() => import("@/components/charts/score-distribution-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-60 w-full" />,
})

const bandLabel = (b: number) => `${toBnDigits(b * 10)}–${toBnDigits(b === 9 ? 100 : b * 10 + 9)}%`
const n2 = (x: number) => toBnDigits(Number.isInteger(x) ? x : x.toFixed(2))

function exportCsv(r: ExamReport) {
  downloadCsv(`report-${r.exam.id}.csv`, [
    ["rank", "name", "institution", "score", "total", "correct", "wrong", "skipped", "accuracy_%", "time_sec", "tab_switches", "submitted_at"],
    ...r.students.map(({ attempt: a, student: s }, i) => [
      i + 1,
      s.name,
      s.institution ?? "",
      a.score,
      a.totalMarks,
      a.correct,
      a.wrong,
      a.skipped,
      Math.round(attemptAccuracy(a) * 100),
      a.timeTakenSec,
      a.tabSwitches,
      a.submittedAt,
    ]),
  ])
}

/** Page 31: exam report. */
export function ExamReportView() {
  const { id } = useParams<{ id: string }>()
  const q = useQuery({ queryKey: qk.teacher.report(id), queryFn: () => api.teacher.report(id) })

  if (q.isPending) return <PageSkeleton />
  if (q.isError) return <ErrorState title={q.error.message} onRetry={() => q.refetch()} />
  const r = q.data
  const total = r.exam.questionCount * r.exam.settings.marksPerQuestion

  return (
    <div className="space-y-8">
      <PageHeader
        back={{ href: "/teacher/exams", label: "পরীক্ষা" }}
        title={r.exam.title}
        lead={[r.batchName, r.exam.start ? formatBnDateTime(r.exam.start) : null, `${toBnDigits(r.exam.questionCount)}টি প্রশ্ন`].filter(Boolean).join(" · ")}
        actions={
          r.participants > 0 && (
            <Button variant="outline" onClick={() => exportCsv(r)}>
              <Download aria-hidden="true" /> CSV এক্সপোর্ট
            </Button>
          )
        }
      />

      {r.participants === 0 ? (
        <div className="card-brand">
          <EmptyState title="এখনো কেউ অংশ নেয়নি" description="শিক্ষার্থীরা জমা দিলে এখানে রিপোর্ট তৈরি হবে।" />
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {[
              { k: "অংশগ্রহণ", v: `${toBnDigits(r.participants)} জন` },
              { k: "গড় নম্বর", v: `${n2(r.avgScore)}/${toBnDigits(total)}` },
              { k: "গড় শতাংশ", v: bnPercent(r.avgPercent) },
              { k: "সর্বোচ্চ / সর্বনিম্ন", v: `${n2(r.highest)} / ${n2(r.lowest)}` },
              { k: "গড় সময়", v: formatBnDuration(r.avgTimeSec) },
            ].map((t) => (
              <div key={t.k} className="card-brand space-y-1 p-5">
                <dt className="text-sm text-ink-2">{t.k}</dt>
                <dd className="num text-xl font-extrabold sm:text-2xl">{t.v}</dd>
              </div>
            ))}
          </dl>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section aria-labelledby="dist-title" className="card-brand space-y-3 p-5">
              <div>
                <h2 id="dist-title" className="text-h3">
                  নম্বরের বণ্টন
                </h2>
                <p className="text-sm text-ink-2">কত জন কোন শতাংশের ঘরে। বারের উপর রাখলে বিস্তারিত।</p>
              </div>
              <ScoreDistributionChart distribution={r.distribution} />
              <details className="text-sm">
                <summary className="w-fit cursor-pointer rounded-sm font-semibold text-ink-2 hover:text-ink">টেবিলে দেখো</summary>
                <table className="mt-3 w-full text-left">
                  <caption className="sr-only">নম্বরের বণ্টন</caption>
                  <thead className="text-ink-2">
                    <tr>
                      <th className="py-1 font-semibold">নম্বর</th>
                      <th className="py-1 text-right font-semibold">শিক্ষার্থী</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-al-2">
                    {r.distribution.map((d) => (
                      <tr key={d.band}>
                        <td className="py-1">{bandLabel(d.band)}</td>
                        <td className="num py-1 text-right">{toBnDigits(d.count)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </section>

            <section aria-labelledby="qrate-title" className="card-brand space-y-3 p-5">
              <div>
                <h2 id="qrate-title" className="text-h3">
                  প্রশ্নভিত্তিক সঠিক উত্তরের হার
                </h2>
                <p className="text-sm text-ink-2">সবচেয়ে কম সঠিক হওয়া প্রশ্ন উপরে। ৫০%-এর নিচেরগুলো চিহ্নিত।</p>
              </div>
              <ol className="space-y-2">
                {r.questions.map((s) => {
                  const low = s.correctRate < 0.5
                  return (
                    <li key={s.question.id}>
                      <details className={cn("rounded-[10px] px-3 py-2.5", low ? "bg-danger-tint" : "bg-al-0 shadow-[inset_0_0_0_1px_var(--color-al-2)]")}>
                        <summary className="cursor-pointer list-none space-y-1.5">
                          <span className="flex items-center gap-2 text-sm">
                            <span className="num shrink-0 font-semibold">প্রশ্ন {toBnDigits(s.index + 1)}</span>
                            {low && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-danger">
                                <AlertTriangle aria-hidden="true" className="size-3.5" /> কঠিন লেগেছে
                              </span>
                            )}
                            <span className="num ml-auto font-bold">{bnPercent(s.correctRate)}</span>
                          </span>
                          <span className="block h-1.5 rounded-full bg-surface" aria-hidden="true">
                            <span className={cn("block h-full rounded-full", low ? "bg-danger" : "bg-ink")} style={{ width: `${Math.max(2, s.correctRate * 100)}%` }} />
                          </span>
                          <MathText as="span" text={s.question.text} className="line-clamp-1 block text-xs text-ink-2" />
                        </summary>
                        <div className="mt-3 border-t border-al-2 pt-3">
                          <p className="mb-2 text-xs text-ink-2">
                            উত্তর দিয়েছে {toBnDigits(s.answered)} জন · বাদ {toBnDigits(s.skipped)} জন
                          </p>
                          <QuestionPreview q={s.question} />
                        </div>
                      </details>
                    </li>
                  )
                })}
              </ol>
            </section>
          </div>

          <section aria-labelledby="stu-title" className="space-y-3">
            <h2 id="stu-title" className="text-h3">
              শিক্ষার্থীদের ফলাফল
            </h2>
            <div className="card-brand hidden overflow-hidden md:block">
              <Table>
                <caption className="sr-only">শিক্ষার্থীদের ফলাফল</caption>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">র‍্যাংক</TableHead>
                    <TableHead>নাম</TableHead>
                    <TableHead className="text-right">নম্বর</TableHead>
                    <TableHead className="text-right">নির্ভুলতা</TableHead>
                    <TableHead className="text-right">সময়</TableHead>
                    <TableHead>নোট</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {r.students.map(({ attempt: a, student: s }, i) => (
                    <TableRow key={a.id}>
                      <TableCell className="num font-bold">{toBnDigits(i + 1)}</TableCell>
                      <TableCell>
                        <Link href={`/teacher/students/${s.id}`} className="rounded-sm font-heading font-semibold hover:underline">
                          {s.name}
                        </Link>
                        <span className="block text-xs text-ink-2">{s.institution}</span>
                      </TableCell>
                      <TableCell className="num text-right font-bold">
                        {n2(a.score)}/{toBnDigits(a.totalMarks)}
                      </TableCell>
                      <TableCell className="num text-right">{bnPercent(attemptAccuracy(a))}</TableCell>
                      <TableCell className="text-right text-sm">{formatBnDuration(a.timeTakenSec)}</TableCell>
                      <TableCell>
                        {a.tabSwitches > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-danger">
                            <AlertTriangle aria-hidden="true" className="size-3.5" /> ট্যাব বদল {toBnDigits(a.tabSwitches)}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="space-y-2 md:hidden">
              {r.students.map(({ attempt: a, student: s }, i) => (
                <li key={a.id} className="card-brand flex items-center gap-3 p-4">
                  <span className="num w-6 font-bold text-ink-2">{toBnDigits(i + 1)}</span>
                  <Link href={`/teacher/students/${s.id}`} className="min-w-0 flex-1 rounded-sm">
                    <span className="block truncate font-heading font-semibold">{s.name}</span>
                    <span className="text-xs text-ink-2">
                      {bnPercent(attemptAccuracy(a))} · {formatBnDuration(a.timeTakenSec)}
                      {a.tabSwitches > 0 && <span className="text-danger"> · ট্যাব বদল {toBnDigits(a.tabSwitches)}</span>}
                    </span>
                  </Link>
                  <span className="num font-bold">
                    {n2(a.score)}/{toBnDigits(a.totalMarks)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
