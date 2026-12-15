"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Check, CheckCheck, RotateCcw, X } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MathText } from "@/components/exam/math-text"
import { PageHeader, StudentPage } from "@/components/layout/page-header"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDate, toBnDigits } from "@/lib/bn"
import type { Mistake } from "@/types/progress"

const LABELS = { a: "ক", b: "খ", c: "গ", d: "ঘ" } as const

function MistakeCard({ m, onLearned, busy }: { m: Mistake; onLearned: () => void; busy: boolean }) {
  const q = m.question
  const mine = q.options.find((o) => o.id === m.lastChoice)
  const right = q.options.find((o) => o.id === q.correct)
  return (
    <article className="card-brand space-y-4 p-5" aria-label={`${m.topicName}: ভুল প্রশ্ন`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
        <span>
          {m.topicName} · ভুল হয়েছে <span className="num">{toBnDigits(m.timesWrong)}</span> বার · শেষবার {formatBnDate(m.lastWrongAt, { year: false })}
        </span>
        {m.fixedLater && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2 py-0.5 font-semibold text-success">
            <CheckCheck aria-hidden="true" className="size-3.5" /> পরে সঠিক করেছো
          </span>
        )}
      </div>
      <MathText as="div" text={q.text} className="text-[16px] font-medium" />
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex items-start gap-2 rounded-[10px] bg-danger-tint px-3 py-2.5 text-danger">
          <X aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0">
            <dt className="text-xs font-semibold">তোমার উত্তর</dt>
            <dd className="text-ink">
              {mine ? (
                <>
                  <span className="font-heading font-bold">({LABELS[mine.id]}) </span>
                  <MathText text={mine.text} />
                </>
              ) : (
                "—"
              )}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2 rounded-[10px] bg-success-tint px-3 py-2.5 text-success">
          <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0">
            <dt className="text-xs font-semibold">সঠিক উত্তর</dt>
            <dd className="text-ink">
              {right && (
                <>
                  <span className="font-heading font-bold">({LABELS[right.id]}) </span>
                  <MathText text={right.text} />
                </>
              )}
            </dd>
          </div>
        </div>
      </dl>
      <details className="rounded-[10px] bg-al-0 px-4 py-3 text-[15px] shadow-[inset_0_0_0_1px_var(--color-al-2)]">
        <summary className="cursor-pointer rounded-sm font-heading font-semibold">ব্যাখ্যা</summary>
        <MathText as="div" text={q.explanation} className="mt-2 text-ink-2" />
      </details>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="dark" disabled={busy} onClick={onLearned}>
          <CheckCheck aria-hidden="true" /> শিখে ফেলেছি
        </Button>
        <Button asChild size="sm" variant="ghost">
          <Link href={`/results/${m.attemptId}`}>ফলাফলে দেখো</Link>
        </Button>
      </div>
    </article>
  )
}

/** Page 17: Mistake notebook. */
export function MistakesView() {
  const router = useRouter()
  const qc = useQueryClient()
  const [subject, setSubject] = React.useState("all")
  const [chapter, setChapter] = React.useState("all")
  const q = useQuery({ queryKey: qk.mistakes, queryFn: api.mistakes.list })

  const learned = useMutation({
    mutationFn: (questionId: string) => api.mistakes.markLearned(questionId),
    onMutate: async (questionId) => {
      await qc.cancelQueries({ queryKey: qk.mistakes })
      const prev = qc.getQueryData<Mistake[]>(qk.mistakes)
      qc.setQueryData<Mistake[]>(qk.mistakes, (list) => list?.filter((m) => m.question.id !== questionId))
      return { prev }
    },
    onError: (_e, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.mistakes, ctx.prev)
      toast.error("সেভ করা যায়নি, আবার চেষ্টা করো")
    },
    onSuccess: () => toast.success("ভুলের খাতা থেকে সরানো হয়েছে"),
  })

  const practice = useMutation({
    mutationFn: (ids: string[]) => api.mistakes.practice(ids),
    onSuccess: (exam) => router.push(`/exams/${exam.id}/instructions`),
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "পরীক্ষা তৈরি করা যায়নি"),
  })

  const all = q.data ?? []
  const subjects = [...new Map(all.map((m) => [m.question.subjectId, m.subjectName])).entries()]
  const chapters = [
    ...new Map(all.filter((m) => subject === "all" || m.question.subjectId === subject).map((m) => [m.question.chapterId, m.chapterName])).entries(),
  ]
  const shown = all.filter(
    (m) => (subject === "all" || m.question.subjectId === subject) && (chapter === "all" || m.question.chapterId === chapter)
  )
  // Group by subject → chapter for display.
  const groups = new Map<string, { title: string; items: Mistake[] }>()
  for (const m of shown) {
    const key = m.question.chapterId
    const g = groups.get(key) ?? { title: `${m.subjectName} · ${m.chapterName}`, items: [] }
    g.items.push(m)
    groups.set(key, g)
  }

  return (
    <StudentPage>
      <PageHeader
        title="ভুলের খাতা"
        lead="যে প্রশ্নগুলো অন্তত একবার ভুল করেছো। শিখে ফেললে চিহ্ন দিয়ে সরিয়ে দাও।"
        actions={
          shown.length > 0 && (
            <Button variant="orange" disabled={practice.isPending} onClick={() => practice.mutate(shown.map((m) => m.question.id))}>
              <RotateCcw aria-hidden="true" />
              {practice.isPending ? "তৈরি হচ্ছে…" : "শুধু ভুলগুলো আবার দাও"}
            </Button>
          )
        }
      />

      {all.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <label htmlFor="mk-subject" className="sr-only">
            বিষয়
          </label>
          <Select
            value={subject}
            onValueChange={(v) => {
              setSubject(v)
              setChapter("all")
            }}
          >
            <SelectTrigger id="mk-subject" size="sm" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব বিষয়</SelectItem>
              {subjects.map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <label htmlFor="mk-chapter" className="sr-only">
            অধ্যায়
          </label>
          <Select value={chapter} onValueChange={setChapter}>
            <SelectTrigger id="mk-chapter" size="sm" className="w-56 max-w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব অধ্যায়</SelectItem>
              {chapters.map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-sm text-ink-2">
            <span className="num">{toBnDigits(shown.length)}</span>টি প্রশ্ন
          </span>
        </div>
      )}

      {q.isPending ? (
        <ListSkeleton rows={4} />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => q.refetch()} />
        </div>
      ) : all.length === 0 ? (
        <div className="card-brand">
          <EmptyState
            title="ভুলের খাতা খালি"
            description="পরীক্ষায় কোনো প্রশ্ন ভুল হলে সেটা এখানে জমা হবে।"
            action={
              <Button asChild>
                <Link href="/subjects">টেস্ট দাও</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="space-y-8">
          {[...groups.entries()].map(([key, g]) => (
            <section key={key} aria-labelledby={`mk-${key}`} className="space-y-3">
              <h2 id={`mk-${key}`} className="font-heading text-lg font-bold">
                {g.title} <span className="num text-sm font-normal text-ink-2">({toBnDigits(g.items.length)})</span>
              </h2>
              {g.items.map((m) => (
                <MistakeCard
                  key={m.question.id}
                  m={m}
                  busy={learned.isPending && learned.variables === m.question.id}
                  onLearned={() => learned.mutate(m.question.id)}
                />
              ))}
            </section>
          ))}
        </div>
      )}
    </StudentPage>
  )
}
