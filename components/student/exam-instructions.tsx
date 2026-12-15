"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Ban, Clock, Hourglass, ListChecks, MinusCircle, Trophy } from "lucide-react"
import { Countdown, ErrorState, PageSkeleton, StatusBadge } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { PageHeader, StudentPage } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDateTime, formatBnDuration, toBnDigits } from "@/lib/bn"

/** Page 11: exam instructions. "নিয়ম পড়েছি" must be ticked before "শুরু করো" works. */
export function ExamInstructionsView() {
  const { examId } = useParams<{ examId: string }>()
  const router = useRouter()
  const [agreed, setAgreed] = React.useState(false)
  const q = useQuery({ queryKey: qk.exams.detail(examId), queryFn: () => api.exams.get(examId) })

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

  const e = q.data
  const live = e.type === "live"
  const totalMarks = e.questionCount * e.settings.marksPerQuestion
  const alreadyDone = e.settings.oneAttempt && !!e.myAttemptId
  const notStarted = live && (e.status === "upcoming" || e.status === "registration")
  const ended = live && e.status === "ended"
  const canStart = !alreadyDone && !notStarted && !ended && e.questionCount > 0

  const facts = [
    { icon: ListChecks, label: "প্রশ্ন", value: `${toBnDigits(e.questionCount)}টি MCQ` },
    { icon: Hourglass, label: "সময়", value: formatBnDuration(e.durationSec) },
    { icon: Trophy, label: "পূর্ণমান", value: toBnDigits(totalMarks) },
    {
      icon: MinusCircle,
      label: "নেগেটিভ মার্কিং",
      value: e.settings.negativeMarking ? `প্রতি ভুলে ${toBnDigits(e.settings.negativeMarking)} কাটা` : "নেই",
    },
  ]

  const rules = [
    "শুরু করলে টাইমার আর থামবে না। সময় শেষ হলে উত্তরগুলো নিজে থেকেই জমা হয়ে যাবে।",
    ...(live
      ? [
          "লাইভ পরীক্ষা একবারই দেওয়া যাবে।",
          e.end ? `যখনই শুরু করো, পরীক্ষা ${formatBnDateTime(e.end)}-এ শেষ হবে।` : "",
        ]
      : []),
    "পরীক্ষার সময় অন্য ট্যাব বা অ্যাপে যেও না। প্রতিবার গোনা হয় এবং শিক্ষক দেখতে পান।",
    "পেজ রিফ্রেশ হলেও উত্তর হারাবে না; এই ডিভাইসে সেভ থাকে।",
    "যেকোনো প্রশ্ন “রিভিউর জন্য চিহ্নিত” করে পরে আবার দেখতে পারবে।",
    "কিবোর্ডে ১–৪ বা A–D চেপে উত্তর দাও, ← → দিয়ে আগের/পরের প্রশ্নে যাও।",
  ].filter(Boolean)

  return (
    <StudentPage className="max-w-3xl">
      <PageHeader
        back={{ href: live ? "/live-exams" : e.chapterIds[0] ? `/chapters/${e.chapterIds[0]}` : "/subjects", label: "ফিরে যাও" }}
        title={e.title}
        actions={live ? <StatusBadge status={e.status} /> : undefined}
      />

      <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {facts.map((f) => (
          <div key={f.label} className="card-brand space-y-1 p-4">
            <dt className="flex items-center gap-1.5 text-sm text-ink-2">
              <f.icon aria-hidden="true" className="size-4" />
              {f.label}
            </dt>
            <dd className="font-heading text-lg font-bold">{f.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="rules-title" className="card-brand mb-6 p-5 sm:p-6">
        <h2 id="rules-title" className="text-h3 mb-4">
          নিয়মাবলি
        </h2>
        <ol className="space-y-3">
          {rules.map((r, i) => (
            <li key={i} className="flex gap-3 text-[15px]">
              <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-al-0 text-xs font-bold shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                {toBnDigits(i + 1)}
              </span>
              <span>{r}</span>
            </li>
          ))}
        </ol>
      </section>

      {alreadyDone ? (
        <div className="card-brand flex flex-wrap items-center justify-between gap-4 p-5">
          <p className="flex items-center gap-2 font-heading font-semibold">
            <Ban aria-hidden="true" className="size-5 text-ink-2" /> তুমি এই পরীক্ষা আগেই দিয়েছো।
          </p>
          <Button asChild variant="dark">
            <Link href={`/results/${e.myAttemptId}`}>ফলাফল দেখো</Link>
          </Button>
        </div>
      ) : notStarted ? (
        <div className="card-brand space-y-3 p-5">
          <p className="flex items-center gap-2 font-heading font-semibold">
            <Clock aria-hidden="true" className="size-5 text-ink-2" /> পরীক্ষা এখনো শুরু হয়নি। শুরু হতে বাকি:
          </p>
          <Countdown target={e.start ?? ""} size="sm" srPrefix="পরীক্ষা শুরু হতে বাকি" />
        </div>
      ) : ended ? (
        <div className="card-brand p-5">
          <p className="font-heading font-semibold">এই লাইভ পরীক্ষার সময় শেষ হয়ে গেছে।</p>
        </div>
      ) : e.questionCount === 0 ? (
        <div className="card-brand p-5">
          <p className="font-heading font-semibold">এই পরীক্ষায় এখনো প্রশ্ন যোগ হয়নি।</p>
        </div>
      ) : null}

      {canStart && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-surface p-5 shadow-card">
          <div className="flex items-center gap-3">
            <Checkbox id="agree" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} />
            <Label htmlFor="agree" className="text-[15px]">
              নিয়ম পড়েছি
            </Label>
          </div>
          <Button variant="orange" disabled={!agreed} onClick={() => router.push(`/exams/${e.id}/take`)}>
            শুরু করো <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      )}
    </StudentPage>
  )
}
