"use client"

import * as React from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import { useParams, useRouter } from "next/navigation"
import { useMutation, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { AlertTriangle, Check, Clock, MinusCircle, RotateCcw, Trophy, X } from "lucide-react"
import { EmptyState, ErrorState, PageSkeleton, Ruler, SegTabs } from "@/components/brand"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { MathText } from "@/components/exam/math-text"
import { DoubtDialog } from "@/components/exam/doubt-dialog"
import { attemptAccuracy } from "@/components/exam/shared"
import { PageHeader, StudentPage } from "@/components/layout/page-header"
import type { TopicRow } from "@/components/charts/topic-accuracy-chart"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, formatBnDateTime, formatBnDuration, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { AttemptResult } from "@/types/exam"
import type { OptionId } from "@/types/question"

const TopicAccuracyChart = dynamic(() => import("@/components/charts/topic-accuracy-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-48 w-full" />,
})

const LABELS: Record<OptionId, string> = { a: "ক", b: "খ", c: "গ", d: "ঘ" }

function topicRows(r: AttemptResult): TopicRow[] {
  const rows = r.topics
    .map((t) => {
      const qs = r.questions.filter((q) => q.topicId === t.id)
      const ans = r.answers.filter((a) => qs.some((q) => q.id === a.questionId))
      const answered = ans.filter((a) => a.choice !== null).length
      const correct = ans.filter((a) => a.isCorrect).length
      return { id: t.id, name: t.name, total: qs.length, answered, correct, pct: answered ? (correct / answered) * 100 : null }
    })
    .filter((row) => row.total > 0)
  // Weakest first: the chart's job is to show where to spend time next.
  return rows.sort((a, b) => (a.pct ?? -1) - (b.pct ?? -1))
}

type Filter = "all" | "wrong" | "skipped" | "correct"

/** Page 13: result and solutions. */
export function ResultView() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const router = useRouter()
  const [filter, setFilter] = React.useState<Filter>("all")
  const q = useQuery({ queryKey: qk.attempts.result(attemptId), queryFn: () => api.attempts.result(attemptId) })
  const retest = useMutation({
    mutationFn: () => api.exams.retest(attemptId),
    onSuccess: (exam) => router.push(`/exams/${exam.id}/instructions`),
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "নতুন পরীক্ষা তৈরি করা যায়নি"),
  })

  if (q.isPending) {
    return (
      <StudentPage>
        <PageSkeleton />
      </StudentPage>
    )
  }
  if (q.isError) {
    return (
      <StudentPage>
        <div className="card-brand">
          <ErrorState title={q.error.message} onRetry={() => q.refetch()} />
        </div>
      </StudentPage>
    )
  }

  const r = q.data
  const accuracy = attemptAccuracy(r)
  const rows = topicRows(r)
  const chapterId = r.exam.chapterIds[0]
  const answerOf = (qid: string) => r.answers.find((a) => a.questionId === qid)
  const mistakes = r.wrong + r.skipped
  const list = r.questions
    .map((question, i) => ({ question, i, answer: answerOf(question.id) }))
    .filter(({ answer }) =>
      filter === "all"
        ? true
        : filter === "correct"
          ? answer?.isCorrect
          : filter === "skipped"
            ? !answer || answer.choice === null
            : answer && answer.choice !== null && !answer.isCorrect
    )

  return (
    <StudentPage className="space-y-8">
      <PageHeader
        back={chapterId ? { href: `/chapters/${chapterId}`, label: "অধ্যায়ে ফিরে যাও" } : { href: "/history", label: "পরীক্ষার ইতিহাস" }}
        title={r.exam.title}
        lead={`জমা দিয়েছো ${formatBnDateTime(r.submittedAt)}`}
      />

      {/* Score summary */}
      <section aria-labelledby="score-title" className="card-brand grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-5 lg:flex-col lg:items-start lg:border-r lg:border-al-2 lg:pr-8">
          <div>
            <h2 id="score-title" className="font-heading text-sm font-semibold text-ink-2">
              স্কোর
            </h2>
            <p className="num text-5xl leading-none font-extrabold">
              {toBnDigits(r.score)}
              <span className="text-2xl text-ink-2">/{toBnDigits(r.totalMarks)}</span>
            </p>
          </div>
          {r.rank && (
            <p className="inline-flex items-center gap-2 rounded-full bg-orange-tint px-3 py-1.5 font-heading text-sm font-semibold text-orange-text">
              <Trophy aria-hidden="true" className="size-4" /> এই পরীক্ষায় র‍্যাংক <span className="num">{toBnDigits(r.rank)}</span>
            </p>
          )}
        </div>
        <div className="min-w-0 space-y-5">
          <Ruler
            value={accuracy}
            majors={["০%", "২৫%", "৫০%", "৭৫%", "১০০%"]}
            minorPerGap={4}
            label={`নির্ভুলতা ${bnPercent(accuracy)}`}
            aria-label="এই পরীক্ষার নির্ভুলতা"
          />
          <p className="-mt-3 text-xs text-ink-2">নির্ভুলতা = সঠিক ÷ উত্তর দেওয়া প্রশ্ন (বাদ দেওয়াগুলো ধরা হয় না)</p>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-btn bg-success-tint p-3 text-success">
              <dt className="flex items-center gap-1 text-sm font-semibold"><Check aria-hidden="true" className="size-4" />সঠিক</dt>
              <dd className="num text-2xl font-bold">{toBnDigits(r.correct)}</dd>
            </div>
            <div className="rounded-btn bg-danger-tint p-3 text-danger">
              <dt className="flex items-center gap-1 text-sm font-semibold"><X aria-hidden="true" className="size-4" />ভুল</dt>
              <dd className="num text-2xl font-bold">{toBnDigits(r.wrong)}</dd>
            </div>
            <div className="rounded-btn bg-al-0 p-3 text-ink-2 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
              <dt className="flex items-center gap-1 text-sm font-semibold"><MinusCircle aria-hidden="true" className="size-4" />বাদ</dt>
              <dd className="num text-2xl font-bold text-ink">{toBnDigits(r.skipped)}</dd>
            </div>
            <div className="rounded-btn bg-al-0 p-3 text-ink-2 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
              <dt className="flex items-center gap-1 text-sm font-semibold"><Clock aria-hidden="true" className="size-4" />সময়</dt>
              <dd className="font-heading text-lg font-bold text-ink">{formatBnDuration(r.timeTakenSec)}</dd>
            </div>
          </dl>
          {r.tabSwitches > 0 && (
            <p className="flex items-center gap-2 text-sm text-danger">
              <AlertTriangle aria-hidden="true" className="size-4" /> পরীক্ষার সময় অন্য ট্যাবে গেছো {toBnDigits(r.tabSwitches)} বার।
            </p>
          )}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        {mistakes > 0 && (
          <Button variant="orange" disabled={retest.isPending} onClick={() => retest.mutate()}>
            <RotateCcw aria-hidden="true" />
            {retest.isPending ? "তৈরি হচ্ছে…" : "শুধু ভুলগুলো আবার দাও"}
          </Button>
        )}
        {chapterId && (
          <Button asChild variant="outline">
            <Link href={`/chapters/${chapterId}`}>অধ্যায়ে ফিরে যাও</Link>
          </Button>
        )}
      </div>

      {/* Topic breakdown */}
      {rows.length > 0 && (
        <section aria-labelledby="topics-title" className="card-brand space-y-4 p-5 sm:p-6">
          <div>
            <h2 id="topics-title" className="text-h3">
              টপিক অনুযায়ী নির্ভুলতা
            </h2>
            <p className="text-sm text-ink-2">সবচেয়ে দুর্বল টপিক উপরে। বারের উপর রাখলে সংখ্যা দেখাবে।</p>
          </div>
          <TopicAccuracyChart rows={rows} />
          <details className="text-sm">
            <summary className="w-fit cursor-pointer rounded-sm font-semibold text-ink-2 hover:text-ink">টেবিলে দেখো</summary>
            <table className="mt-3 w-full text-left">
              <caption className="sr-only">টপিক অনুযায়ী নির্ভুলতা</caption>
              <thead className="text-ink-2">
                <tr>
                  <th className="py-1.5 font-semibold">টপিক</th>
                  <th className="py-1.5 text-right font-semibold">সঠিক</th>
                  <th className="py-1.5 text-right font-semibold">উত্তর</th>
                  <th className="py-1.5 text-right font-semibold">মোট</th>
                  <th className="py-1.5 text-right font-semibold">নির্ভুলতা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-al-2">
                {rows.map((t) => (
                  <tr key={t.id}>
                    <td className="py-1.5">{t.name}</td>
                    <td className="num py-1.5 text-right">{toBnDigits(t.correct)}</td>
                    <td className="num py-1.5 text-right">{toBnDigits(t.answered)}</td>
                    <td className="num py-1.5 text-right">{toBnDigits(t.total)}</td>
                    <td className="num py-1.5 text-right">{t.pct === null ? "—" : `${toBnDigits(Math.round(t.pct))}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
      )}

      {/* Solutions */}
      <section aria-labelledby="solutions-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="solutions-title" className="text-h3">
            উত্তর ও ব্যাখ্যা
          </h2>
          <SegTabs
            aria-label="কোন প্রশ্নগুলো দেখবে"
            size="sm"
            items={[
              { value: "all", label: `সব (${toBnDigits(r.questions.length)})` },
              { value: "wrong", label: `ভুল (${toBnDigits(r.wrong)})` },
              { value: "skipped", label: `বাদ (${toBnDigits(r.skipped)})` },
              { value: "correct", label: `সঠিক (${toBnDigits(r.correct)})` },
            ]}
            value={filter}
            onValueChange={setFilter}
            panelIdPrefix="sol"
          />
        </div>

        <div id={`sol-${filter}`} role="tabpanel" aria-labelledby={`sol-tab-${filter}`} className="space-y-4">
          {list.length === 0 ? (
            <div className="card-brand">
              <EmptyState compact title="এই তালিকায় কোনো প্রশ্ন নেই" />
            </div>
          ) : (
            list.map(({ question, i, answer }) => {
              const choice = answer?.choice ?? null
              const status = choice === null ? "skipped" : answer?.isCorrect ? "correct" : "wrong"
              return (
                <article key={question.id} aria-labelledby={`sol-q-${question.id}`} className="card-brand space-y-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 id={`sol-q-${question.id}`} className="font-heading text-sm font-semibold text-ink-2">
                      প্রশ্ন <span className="num">{toBnDigits(i + 1)}</span>
                    </h3>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-heading text-[13px] font-semibold",
                        status === "correct" && "bg-success-tint text-success",
                        status === "wrong" && "bg-danger-tint text-danger",
                        status === "skipped" && "bg-al-0 text-ink-2 shadow-[inset_0_0_0_1px_var(--color-al-2)]"
                      )}
                    >
                      {status === "correct" ? <Check aria-hidden="true" className="size-3.5" /> : status === "wrong" ? <X aria-hidden="true" className="size-3.5" /> : <MinusCircle aria-hidden="true" className="size-3.5" />}
                      {status === "correct" ? "সঠিক" : status === "wrong" ? "ভুল" : "উত্তর দাওনি"}
                    </span>
                  </div>
                  <MathText as="div" text={question.text} className="text-[17px] leading-relaxed font-medium" />

                  <ul className="grid gap-2">
                    {question.options.map((o) => {
                      const isCorrect = o.id === question.correct
                      const isMine = o.id === choice
                      return (
                        <li
                          key={o.id}
                          className={cn(
                            "flex items-start gap-3 rounded-[10px] px-3.5 py-2.5",
                            isCorrect
                              ? "bg-success-tint shadow-[inset_0_0_0_1.5px_var(--color-success)]"
                              : isMine
                                ? "bg-danger-tint shadow-[inset_0_0_0_1.5px_var(--color-danger)]"
                                : "bg-surface shadow-[inset_0_0_0_1px_var(--color-al-2)]"
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex size-7 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold",
                              isCorrect ? "bg-success text-white" : isMine ? "bg-danger text-white" : "bg-al-0 text-ink-2"
                            )}
                          >
                            {isCorrect ? <Check className="size-4" /> : isMine ? <X className="size-4" /> : LABELS[o.id]}
                          </span>
                          <span className="min-w-0 flex-1">
                            <MathText text={o.text} />
                            {(isCorrect || isMine) && (
                              <span className={cn("mt-0.5 block text-xs font-semibold", isCorrect ? "text-success" : "text-danger")}>
                                {isCorrect && isMine ? "তোমার উত্তর · সঠিক উত্তর" : isCorrect ? "সঠিক উত্তর" : "তোমার উত্তর · ভুল"}
                              </span>
                            )}
                          </span>
                          <span className="sr-only">বিকল্প {LABELS[o.id]}</span>
                        </li>
                      )
                    })}
                  </ul>

                  <div className="rounded-[10px] bg-al-0 p-4 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                    <p className="mb-1 font-heading text-sm font-semibold">ব্যাখ্যা</p>
                    <MathText as="div" text={question.explanation} className="text-[15px] text-ink-2" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-ink-2">
                      এই প্রশ্নে সময়: {formatBnDuration(answer?.timeSpentSec ?? 0)}
                    </span>
                    <DoubtDialog questionId={question.id} attemptId={r.id} questionText={question.text} questionLabel={`প্রশ্ন ${toBnDigits(i + 1)}`} />
                  </div>
                </article>
              )
            })
          )}
        </div>
      </section>
    </StudentPage>
  )
}
