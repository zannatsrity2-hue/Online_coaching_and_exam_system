"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, BarChart3, ClipboardPlus, FilePlus2, MessageCircleQuestion, SquareLibrary, Users } from "lucide-react"
import { EmptyState, ErrorState, PageSkeleton, Ruler, StatusBadge } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/providers"
import { PageHeader } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, formatBnDateTime, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"

/** Page 25: teacher dashboard. */
export function TeacherDashboardView() {
  const { user } = useAuth()
  const q = useQuery({ queryKey: qk.teacher.dashboard, queryFn: api.teacher.dashboard })

  if (q.isPending) return <PageSkeleton />
  if (q.isError) {
    return (
      <div className="card-brand">
        <ErrorState onRetry={() => q.refetch()} />
      </div>
    )
  }
  const d = q.data

  const tiles = [
    { label: "অপেক্ষমাণ সন্দেহ", value: toBnDigits(d.pendingDoubts), icon: MessageCircleQuestion, href: "/teacher/doubts", hot: d.pendingDoubts > 0 },
    { label: "প্রশ্নব্যাংকে প্রশ্ন", value: toBnDigits(d.questionCount), icon: SquareLibrary, href: "/teacher/questions" },
    { label: "তোমার শিক্ষার্থী", value: toBnDigits(d.studentCount), icon: Users, href: "/teacher/exams" },
    { label: "শেষ পরীক্ষার গড়", value: d.lastExam ? bnPercent(d.lastExam.avgPercent) : "—", icon: BarChart3, href: d.lastExam ? `/teacher/exams/${d.lastExam.exam.id}/report` : "/teacher/exams" },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        title={`স্বাগতম, ${user?.name ?? "শিক্ষক"}`}
        lead="আজ কী কী বাকি, এক নজরে।"
        actions={
          <>
            <Button asChild variant="dark">
              <Link href="/teacher/questions/new">
                <FilePlus2 aria-hidden="true" /> নতুন প্রশ্ন
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/teacher/exams/new">
                <ClipboardPlus aria-hidden="true" /> নতুন পরীক্ষা
              </Link>
            </Button>
          </>
        }
      />

      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label}>
            <Link
              href={t.href}
              className={cn("card-brand card-hover flex h-full flex-col gap-3 p-5", t.hot && "shadow-[0_1px_0_rgb(0_0_0/0.06),inset_0_0_0_2px_var(--color-peach)]")}
            >
              <span className={cn("flex size-10 items-center justify-center rounded-full", t.hot ? "bg-orange text-white" : "bg-al-0 text-ink")}>
                <t.icon aria-hidden="true" className="size-5" />
              </span>
              <span>
                <span className="num block text-3xl font-extrabold">{t.value}</span>
                <span className="text-sm text-ink-2">{t.label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="up-title" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="up-title" className="text-h3">
              সামনের পরীক্ষা
            </h2>
            <Link href="/teacher/exams" className="rounded-sm text-sm font-semibold text-orange-text hover:underline">
              সব পরীক্ষা
            </Link>
          </div>
          {d.upcomingExams.length === 0 ? (
            <div className="card-brand">
              <EmptyState compact title="কোনো পরীক্ষা নির্ধারিত নেই" action={<Button asChild><Link href="/teacher/exams/new">পরীক্ষা তৈরি করো</Link></Button>} />
            </div>
          ) : (
            <ul className="card-brand divide-y divide-al-2">
              {d.upcomingExams.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1 basis-56 space-y-1">
                    <p className="font-heading font-semibold">{e.title}</p>
                    <p className="text-xs text-ink-2">
                      {e.batchName ?? "সব ব্যাচ"} · {e.start ? formatBnDateTime(e.start) : "সময় ঠিক হয়নি"}
                    </p>
                  </div>
                  <StatusBadge status={e.status} />
                  <Button asChild size="sm" variant="ghost">
                    <Link href={e.status === "live" ? `/teacher/exams/${e.id}/report` : `/teacher/exams/${e.id}/edit`}>
                      {e.status === "live" ? "রিপোর্ট" : "এডিট"} <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="last-title" className="space-y-3">
          <h2 id="last-title" className="text-h3">
            শেষ পরীক্ষা
          </h2>
          {d.lastExam ? (
            <div className="card-brand space-y-4 p-5">
              <div>
                <p className="font-heading font-semibold">{d.lastExam.exam.title}</p>
                <p className="text-sm text-ink-2">
                  <span className="num">{toBnDigits(d.lastExam.participants)}</span> জন অংশ নিয়েছে
                </p>
              </div>
              <Ruler
                value={d.lastExam.avgPercent}
                majors={["০%", "৫০%", "১০০%"]}
                minorPerGap={9}
                label={`গড় ${bnPercent(d.lastExam.avgPercent)}`}
                aria-label="শেষ পরীক্ষার গড় নম্বর"
              />
              <Button asChild variant="dark" size="sm">
                <Link href={`/teacher/exams/${d.lastExam.exam.id}/report`}>পুরো রিপোর্ট দেখো</Link>
              </Button>
            </div>
          ) : (
            <div className="card-brand">
              <EmptyState compact title="এখনো কোনো পরীক্ষা শেষ হয়নি" />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
