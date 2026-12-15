"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Check, CheckCheck, ChevronRight, Clock, MessageCircleReply, Send } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton, PageSkeleton, SegTabs } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { MathText } from "@/components/exam/math-text"
import { useAuth } from "@/components/providers"
import { PageHeader, StudentPage } from "@/components/layout/page-header"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDateTime, formatBnRelative, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { DoubtStatus, DoubtWithContext } from "@/types/doubt"

const STATUS: Record<DoubtStatus, { label: string; cls: string; icon: typeof Check }> = {
  open: { label: "অপেক্ষমাণ", cls: "bg-warn-tint text-warn", icon: Clock },
  answered: { label: "উত্তর পাওয়া গেছে", cls: "bg-success-tint text-success", icon: Check },
  resolved: { label: "সমাধান হয়েছে", cls: "bg-al-0 text-ink-2 shadow-[inset_0_0_0_1px_var(--color-al-2)]", icon: CheckCheck },
}

export function DoubtStatusBadge({ status }: { status: DoubtStatus }) {
  const s = STATUS[status]
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 font-heading text-[13px] font-semibold whitespace-nowrap", s.cls)}>
      <s.icon aria-hidden="true" className="size-3.5" />
      {s.label}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Page 19a: my doubts                                                  */
/* ------------------------------------------------------------------ */
const FILTERS = [
  { value: "all", label: "সব" },
  { value: "open", label: "অপেক্ষমাণ" },
  { value: "answered", label: "উত্তর পাওয়া গেছে" },
] as const

export function DoubtsListView() {
  const [filter, setFilter] = React.useState<"all" | "open" | "answered">("all")
  const q = useQuery({ queryKey: qk.doubts.all, queryFn: api.doubts.list })
  const list = (q.data ?? []).filter((d) => filter === "all" || (filter === "open" ? d.status === "open" : d.status !== "open"))

  return (
    <StudentPage className="max-w-4xl">
      <PageHeader
        title="আমার সন্দেহ"
        lead="ফলাফল পেজ থেকে যে প্রশ্নগুলো জিজ্ঞেস করেছো, আর শিক্ষকের উত্তর।"
        actions={<SegTabs aria-label="সন্দেহের অবস্থা" size="sm" items={FILTERS} value={filter} onValueChange={setFilter} panelIdPrefix="dbt" />}
      />
      <div id={`dbt-${filter}`} role="tabpanel" aria-labelledby={`dbt-tab-${filter}`}>
        {q.isPending ? (
          <ListSkeleton rows={4} />
        ) : q.isError ? (
          <div className="card-brand">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : list.length === 0 ? (
          <div className="card-brand">
            <EmptyState
              title={q.data.length ? "এই তালিকায় কিছু নেই" : "এখনো কোনো সন্দেহ জিজ্ঞেস করোনি"}
              description="পরীক্ষার ফলাফল পেজে যেকোনো প্রশ্নের নিচে “সন্দেহ জিজ্ঞেস করো” বোতাম আছে।"
              action={
                <Button asChild variant="outline">
                  <Link href="/history">পরীক্ষার ইতিহাস</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="space-y-3">
            {list.map((d) => (
              <li key={d.id}>
                <Link href={`/doubts/${d.id}`} className="card-brand card-hover flex items-start gap-4 p-5">
                  <span className="min-w-0 flex-1 space-y-2">
                    <span className="flex flex-wrap items-center gap-2">
                      <DoubtStatusBadge status={d.status} />
                      <span className="text-xs text-ink-2">
                        {d.subjectName} · {d.chapterName}
                      </span>
                    </span>
                    <span className="block font-heading font-semibold">{d.text}</span>
                    <span className="line-clamp-2 block text-sm text-ink-2">
                      <MathText text={d.question.text} />
                    </span>
                    <span className="flex flex-wrap gap-x-3 text-xs text-ink-2">
                      <span>{formatBnRelative(d.createdAt)}</span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircleReply aria-hidden="true" className="size-3.5" />
                        <span className="num">{toBnDigits(d.replies.length)}</span>টি উত্তর
                      </span>
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" className="mt-1 size-5 shrink-0 text-ink-2" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </StudentPage>
  )
}

/* ------------------------------------------------------------------ */
/* Page 19b: one doubt: question card + thread                          */
/* ------------------------------------------------------------------ */
const LABELS = { a: "ক", b: "খ", c: "গ", d: "ঘ" } as const

export function DoubtQuestionCard({ d }: { d: DoubtWithContext }) {
  const q = d.question
  return (
    <section aria-labelledby="dq-title" className="card-brand space-y-4 p-5 sm:p-6">
      <h2 id="dq-title" className="font-heading text-sm font-semibold text-ink-2">
        {d.subjectName} · {d.chapterName}
      </h2>
      <MathText as="div" text={q.text} className="text-[17px] leading-relaxed font-medium" />
      <ul className="grid gap-2">
        {q.options.map((o) => {
          const correct = o.id === q.correct
          return (
            <li
              key={o.id}
              className={cn(
                "flex items-start gap-3 rounded-[10px] px-3.5 py-2.5",
                correct ? "bg-success-tint shadow-[inset_0_0_0_1.5px_var(--color-success)]" : "bg-surface shadow-[inset_0_0_0_1px_var(--color-al-2)]"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold",
                  correct ? "bg-success text-white" : "bg-al-0 text-ink-2"
                )}
              >
                {correct ? <Check className="size-4" /> : LABELS[o.id]}
              </span>
              <span className="min-w-0 flex-1">
                <MathText text={o.text} />
                {correct && <span className="mt-0.5 block text-xs font-semibold text-success">সঠিক উত্তর</span>}
              </span>
            </li>
          )
        })}
      </ul>
      <details className="rounded-[10px] bg-al-0 px-4 py-3 text-[15px] shadow-[inset_0_0_0_1px_var(--color-al-2)]">
        <summary className="cursor-pointer rounded-sm font-heading font-semibold">ব্যাখ্যা</summary>
        <MathText as="div" text={q.explanation} className="mt-2 text-ink-2" />
      </details>
    </section>
  )
}

const replySchema = z.object({ text: z.string().trim().min(2, "কিছু একটা লেখো").max(1000, "১০০০ অক্ষরের মধ্যে লেখো") })

export function DoubtThreadView() {
  const { doubtId } = useParams<{ doubtId: string }>()
  const { user } = useAuth()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: qk.doubts.detail(doubtId), queryFn: () => api.doubts.get(doubtId) })
  const form = useForm<z.infer<typeof replySchema>>({ resolver: zodResolver(replySchema), defaultValues: { text: "" } })
  const reply = useMutation({
    mutationFn: (text: string) => api.doubts.reply(doubtId, text),
    onSuccess: (d) => {
      qc.setQueryData(qk.doubts.detail(doubtId), d)
      void qc.invalidateQueries({ queryKey: qk.doubts.all })
      form.reset()
      toast.success("পাঠানো হয়েছে")
    },
    onError: (e) => form.setError("text", { message: e instanceof ApiError ? e.message : "পাঠানো যায়নি" }),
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

  const d = q.data
  const thread = [
    { id: d.id, authorName: d.studentName, authorRole: "student" as const, authorId: d.studentId, text: d.text, createdAt: d.createdAt },
    ...d.replies,
  ]

  return (
    <StudentPage className="max-w-3xl space-y-6">
      <PageHeader back={{ href: "/doubts", label: "আমার সন্দেহ" }} title="সন্দেহ" actions={<DoubtStatusBadge status={d.status} />} />
      <DoubtQuestionCard d={d} />

      <section aria-labelledby="thread-title" className="space-y-4">
        <h2 id="thread-title" className="text-h3">
          আলোচনা
        </h2>
        <ol className="space-y-3">
          {thread.map((m) => {
            const mine = m.authorId === user?.id
            const teacher = m.authorRole === "teacher"
            return (
              <li key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <article
                  aria-label={`${m.authorName}${teacher ? " (শিক্ষক)" : ""}`}
                  className={cn(
                    "max-w-[85%] space-y-1.5 rounded-card px-4 py-3",
                    mine ? "rounded-br-sm bg-ink text-white" : "rounded-bl-sm bg-surface shadow-card"
                  )}
                >
                  <p className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={cn("font-heading font-semibold", mine ? "text-white/85" : "text-ink")}>{mine ? "তুমি" : m.authorName}</span>
                    {teacher && <span className="rounded-full bg-orange-tint px-2 py-0.5 font-semibold text-orange-text">শিক্ষক</span>}
                    <time dateTime={m.createdAt} className={mine ? "text-white/70" : "text-ink-2"}>
                      {formatBnDateTime(m.createdAt)}
                    </time>
                  </p>
                  <p className="text-[15px] whitespace-pre-wrap">{m.text}</p>
                </article>
              </li>
            )
          })}
        </ol>
        {d.replies.length === 0 && <p className="text-sm text-ink-2">শিক্ষক এখনো উত্তর দেননি। উত্তর এলে নোটিফিকেশন পাবে।</p>}

        <form
          noValidate
          className="card-brand space-y-3 p-4"
          onSubmit={form.handleSubmit(({ text }) => reply.mutate(text))}
        >
          <Field data-invalid={!!form.formState.errors.text}>
            <FieldLabel htmlFor="reply-text">আরও কিছু জিজ্ঞেস করতে চাও?</FieldLabel>
            <Textarea id="reply-text" rows={3} aria-invalid={!!form.formState.errors.text} {...form.register("text")} />
            <FieldError errors={[form.formState.errors.text]} />
          </Field>
          <Button type="submit" variant="dark" disabled={reply.isPending}>
            <Send aria-hidden="true" />
            {reply.isPending ? "পাঠানো হচ্ছে…" : "পাঠাও"}
          </Button>
        </form>
      </section>
    </StudentPage>
  )
}
