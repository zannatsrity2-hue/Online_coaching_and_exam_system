"use client"

import Link from "next/link"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { CalendarDays, Check, Clock, Hourglass, ListChecks } from "lucide-react"
import { Countdown, StatusBadge } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { api, ApiError, type ExamWithStatus } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDate, formatBnDuration, formatBnTime, toBnDigits } from "@/lib/bn"

function Meta({ exam }: { exam: ExamWithStatus }) {
  const rows = [
    { icon: CalendarDays, sr: "তারিখ", value: exam.start ? formatBnDate(exam.start, { year: false }) : "—" },
    { icon: Clock, sr: "সময়", value: exam.start ? formatBnTime(exam.start) : "—" },
    { icon: Hourglass, sr: "সময়সীমা", value: formatBnDuration(exam.durationSec) },
    { icon: ListChecks, sr: "প্রশ্নসংখ্যা", value: `${toBnDigits(exam.questionCount)}টি প্রশ্ন` },
  ]
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-ink-2">
      {rows.map((r) => (
        <div key={r.sr} className="flex items-center gap-1.5">
          <dt>
            <r.icon aria-hidden="true" className="size-4" />
            <span className="sr-only">{r.sr}</span>
          </dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function StudentAction({ exam }: { exam: ExamWithStatus }) {
  const qc = useQueryClient()
  const register = useMutation({
    mutationFn: () => api.exams.register(exam.id),
    onSuccess: () => {
      toast.success("রেজিস্ট্রেশন হয়েছে। পরীক্ষার আগে নোটিফিকেশন পাবে।")
      void qc.invalidateQueries({ queryKey: qk.exams.all })
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "রেজিস্ট্রেশন হয়নি"),
  })

  if (exam.myAttemptId) {
    return (
      <Button asChild variant="outline" className="w-full">
        <Link href={`/results/${exam.myAttemptId}`}>ফলাফল দেখো</Link>
      </Button>
    )
  }
  if (exam.status === "live") {
    return (
      <Button asChild variant="orange" className="w-full">
        <Link href={`/exams/${exam.id}/instructions`}>শুরু করো</Link>
      </Button>
    )
  }
  if (exam.status === "ended") {
    return <p className="rounded-btn bg-al-0 py-3 text-center text-sm text-ink-2">এই পরীক্ষায় অংশ নাওনি</p>
  }
  if (exam.registered) {
    return (
      <p className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-btn bg-success-tint text-sm font-semibold text-success">
        <Check aria-hidden="true" className="size-4" />
        রেজিস্ট্রেশন হয়েছে
      </p>
    )
  }
  return (
    <Button variant="dark" className="w-full" disabled={register.isPending} onClick={() => register.mutate()}>
      {register.isPending ? "অপেক্ষা করো…" : "রেজিস্টার করো"}
    </Button>
  )
}

/** Live exam card: status, date, time, duration, question count, countdown and the right action. */
export function LiveExamCard({ exam, context = "public" }: { exam: ExamWithStatus; context?: "public" | "student" }) {
  const live = exam.status === "live"
  const ended = exam.status === "ended"
  const target = (live ? exam.end : exam.start) ?? ""
  const phrase = live ? "শেষ হতে বাকি" : "শুরু হতে বাকি"

  return (
    <li className="card-brand flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={exam.status} />
        <span className="rounded-full bg-al-0 px-2.5 py-0.5 font-heading text-xs font-semibold text-ink-2 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
          {exam.level.toUpperCase()}
        </span>
      </div>
      <h3 className="font-heading text-lg leading-snug font-bold">{exam.title}</h3>
      <Meta exam={exam} />
      {!ended && (
        <div className="space-y-2 rounded-[10px] bg-al-0 p-3 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
          <p className="font-heading text-[13px] font-semibold text-ink-2">{phrase}</p>
          <Countdown target={target} size="sm" srPrefix={`${exam.title} ${phrase}`} />
        </div>
      )}
      <div className="mt-auto">
        {context === "student" ? (
          <StudentAction exam={exam} />
        ) : (
          <Button asChild variant="dark" className="w-full">
            <Link href={live ? "/live-exams" : "/register"}>{live ? "এখনই অংশ নাও" : "রেজিস্টার করো"}</Link>
          </Button>
        )}
      </div>
    </li>
  )
}
