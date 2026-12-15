"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { CheckCheck, ChevronLeft, Send } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton, SegTabs } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DoubtQuestionCard, DoubtStatusBadge } from "@/components/student/doubts-views"
import { PageHeader } from "@/components/layout/page-header"
import { useAuth } from "@/components/providers"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDateTime, formatBnRelative, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { InboxDoubt } from "@/types/teacher"

const TABS = [
  { value: "open", label: "অপেক্ষমাণ" },
  { value: "answered", label: "উত্তর দেওয়া" },
  { value: "resolved", label: "সমাধান" },
  { value: "all", label: "সব" },
] as const
type Tab = (typeof TABS)[number]["value"]

const replySchema = z.object({ text: z.string().trim().min(2, "উত্তর লেখো").max(2000, "২০০০ অক্ষরের মধ্যে লেখো") })

function DoubtDetail({ d, onBack }: { d: InboxDoubt; onBack: () => void }) {
  const qc = useQueryClient()
  const { user } = useAuth()
  const form = useForm<z.infer<typeof replySchema>>({ resolver: zodResolver(replySchema), defaultValues: { text: "" } })
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: qk.teacher.doubts })
    void qc.invalidateQueries({ queryKey: qk.teacher.dashboard })
  }
  const reply = useMutation({
    mutationFn: (text: string) => api.doubts.reply(d.id, text),
    onSuccess: () => {
      refresh()
      form.reset()
      toast.success("উত্তর পাঠানো হয়েছে")
    },
    onError: (e) => form.setError("text", { message: e instanceof ApiError ? e.message : "পাঠানো যায়নি" }),
  })
  const resolve = useMutation({
    mutationFn: () => api.teacher.resolveDoubt(d.id),
    onSuccess: () => {
      refresh()
      toast.success("সমাধান হয়েছে হিসেবে চিহ্নিত")
    },
    onError: () => toast.error("সেভ করা যায়নি"),
  })

  const thread = [{ id: d.id, authorId: d.studentId, authorName: d.studentName, authorRole: "student" as const, text: d.text, createdAt: d.createdAt }, ...d.replies]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" className="lg:hidden" onClick={onBack}>
          <ChevronLeft aria-hidden="true" /> তালিকা
        </Button>
        <div className="min-w-0 flex-1">
          <Link href={`/teacher/students/${d.studentId}`} className="rounded-sm font-heading text-lg font-bold hover:underline">
            {d.studentName}
          </Link>
          <p className="text-xs text-ink-2">
            {d.studentInstitution} · {formatBnDateTime(d.createdAt)}
          </p>
        </div>
        <DoubtStatusBadge status={d.status} />
      </div>

      <DoubtQuestionCard d={d} />

      <section aria-labelledby="t-thread" className="space-y-3">
        <h3 id="t-thread" className="text-h3">
          আলোচনা
        </h3>
        <ol className="space-y-3">
          {thread.map((m) => {
            const mine = m.authorId === user?.id
            return (
              <li key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <article
                  aria-label={mine ? "তুমি" : m.authorName}
                  className={cn("max-w-[85%] space-y-1 rounded-card px-4 py-3", mine ? "rounded-br-sm bg-ink text-white" : "rounded-bl-sm bg-surface shadow-card")}
                >
                  <p className={cn("text-xs", mine ? "text-white/75" : "text-ink-2")}>
                    <span className="font-heading font-semibold">{mine ? "তুমি" : m.authorName}</span> · {formatBnRelative(m.createdAt)}
                  </p>
                  <p className="text-[15px] whitespace-pre-wrap">{m.text}</p>
                </article>
              </li>
            )
          })}
        </ol>
      </section>

      <form noValidate className="card-brand space-y-3 p-4" onSubmit={form.handleSubmit(({ text }) => reply.mutate(text))}>
        <Field data-invalid={!!form.formState.errors.text}>
          <FieldLabel htmlFor="t-reply">উত্তর লেখো</FieldLabel>
          <Textarea id="t-reply" rows={4} aria-invalid={!!form.formState.errors.text} {...form.register("text")} />
          <FieldError errors={[form.formState.errors.text]} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="dark" disabled={reply.isPending}>
            <Send aria-hidden="true" /> {reply.isPending ? "পাঠানো হচ্ছে…" : "উত্তর পাঠাও"}
          </Button>
          {d.status !== "resolved" && (
            <Button type="button" variant="outline" disabled={resolve.isPending} onClick={() => resolve.mutate()}>
              <CheckCheck aria-hidden="true" /> সমাধান হয়েছে
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}

/** Page 33: doubts inbox. Open doubts oldest first; reply with the question shown above. */
export function DoubtsInboxView() {
  const [tab, setTab] = React.useState<Tab>("open")
  const [subject, setSubject] = React.useState("all")
  const [picked, setPicked] = React.useState<string | null>(null)
  const q = useQuery({ queryKey: qk.teacher.doubts, queryFn: api.teacher.doubts })

  const all = q.data ?? []
  const subjects = [...new Map(all.map((d) => [d.subjectId, d.subjectName])).entries()]
  const list = all
    .filter((d) => (tab === "all" || d.status === tab) && (subject === "all" || d.subjectId === subject))
    // Oldest first, so nobody waits longest.
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const active = list.find((d) => d.id === picked) ?? list[0]
  const openCount = all.filter((d) => d.status === "open").length

  return (
    <>
      <PageHeader
        title="সন্দেহের ইনবক্স"
        lead={openCount ? `${toBnDigits(openCount)}টি সন্দেহ উত্তরের অপেক্ষায়` : "সব সন্দেহের উত্তর দেওয়া হয়েছে"}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SegTabs aria-label="সন্দেহের অবস্থা" size="sm" items={TABS} value={tab} onValueChange={(v) => { setTab(v); setPicked(null) }} />
        <label htmlFor="inbox-subject" className="sr-only">
          বিষয়
        </label>
        <Select value={subject} onValueChange={(v) => { setSubject(v); setPicked(null) }}>
          <SelectTrigger id="inbox-subject" size="sm" className="w-48">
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
      </div>

      {q.isPending ? (
        <ListSkeleton rows={4} />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => q.refetch()} />
        </div>
      ) : list.length === 0 ? (
        <div className="card-brand">
          <EmptyState title="এখানে কোনো সন্দেহ নেই" description={tab === "open" ? "নতুন সন্দেহ এলে এখানে দেখাবে।" : undefined} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
          <nav aria-label="সন্দেহের তালিকা" className={cn(picked ? "hidden lg:block" : "block")}>
            <ul className="card-brand divide-y divide-al-2 overflow-hidden">
              {list.map((d) => {
                const isActive = d.id === active?.id
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => setPicked(d.id)}
                      aria-current={isActive ? "true" : undefined}
                      className={cn("relative block w-full space-y-1 px-4 py-3.5 text-left transition-colors hover:bg-al-0", isActive && "lg:bg-orange-tint")}
                    >
                      {isActive && <span aria-hidden="true" className="absolute inset-y-2 left-0 hidden w-1 rounded-r bg-orange lg:block" />}
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-heading font-semibold">{d.studentName}</span>
                        <span className="shrink-0 text-xs text-ink-2">{formatBnRelative(d.createdAt)}</span>
                      </span>
                      <span className="block truncate text-xs text-ink-2">
                        {d.subjectName} · {d.chapterName}
                      </span>
                      <span className="line-clamp-2 block text-sm">{d.text}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
          {active && (
            <section aria-label="নির্বাচিত সন্দেহ" className={cn("min-w-0", picked ? "block" : "hidden lg:block")}>
              <DoubtDetail key={active.id} d={active} onBack={() => setPicked(null)} />
            </section>
          )}
        </div>
      )}
    </>
  )
}
