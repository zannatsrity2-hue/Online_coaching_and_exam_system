"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Flame, Trophy } from "lucide-react"
import {
  CardSkeleton,
  Countdown,
  EmptyState,
  ErrorState,
  ListSkeleton,
  PageSkeleton,
  Ruler,
  StatusBadge,
  SubjectIcon,
  useNow,
} from "@/components/brand"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/providers"
import { AttemptRows, useStartChapterTest } from "@/components/exam/shared"
import { StudentPage } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, formatBnDateTime, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"

function greeting(now: number | null): string {
  if (now === null) return "স্বাগতম"
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", hour12: false }).format(now)) % 24
  return h < 5 ? "শুভ রাত্রি" : h < 12 ? "শুভ সকাল" : h < 17 ? "শুভ বিকাল" : h < 20 ? "শুভ সন্ধ্যা" : "শুভ রাত্রি"
}

function NextLiveExam() {
  const q = useQuery({ queryKey: qk.exams.list({ type: "live" }), queryFn: () => api.exams.list({ type: "live" }) })
  if (q.isPending) return <CardSkeleton lines={4} className="h-full" />
  if (q.isError) return <div className="card-brand h-full"><ErrorState compact onRetry={() => q.refetch()} /></div>
  const next = q.data
    .filter((e) => e.status !== "ended" && !e.myAttemptId)
    .sort((a, b) => Number(b.status === "live") - Number(a.status === "live") || (a.start ?? "").localeCompare(b.start ?? ""))[0]
  if (!next) {
    return (
      <div className="card-brand h-full">
        <EmptyState compact title="কোনো লাইভ পরীক্ষা নির্ধারিত নেই" description="নতুন পরীক্ষা এলে এখানে কাউন্টডাউন দেখাবে।" />
      </div>
    )
  }
  const live = next.status === "live"
  return (
    <section aria-labelledby="next-live" className="card-brand flex h-full flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="next-live" className="font-heading text-sm font-semibold text-ink-2">
          পরের লাইভ পরীক্ষা
        </h2>
        <StatusBadge status={next.status} />
      </div>
      <div>
        <p className="font-heading text-xl leading-snug font-bold">{next.title}</p>
        {next.start && <p className="mt-1 text-sm text-ink-2">{formatBnDateTime(next.start)}</p>}
      </div>
      <div className="space-y-2">
        <p className="font-heading text-[13px] font-semibold text-ink-2">{live ? "শেষ হতে বাকি" : "শুরু হতে বাকি"}</p>
        <Countdown target={(live ? next.end : next.start) ?? ""} srPrefix={`${next.title} ${live ? "শেষ হতে বাকি" : "শুরু হতে বাকি"}`} />
      </div>
      <div className="mt-auto flex flex-wrap gap-3 pt-2">
        {live ? (
          <Button asChild variant="orange">
            <Link href={`/exams/${next.id}/instructions`}>এখনই শুরু করো</Link>
          </Button>
        ) : (
          <Button asChild variant="dark">
            <Link href="/live-exams">{next.registered ? "বিস্তারিত দেখো" : "রেজিস্টার করো"}</Link>
          </Button>
        )}
      </div>
    </section>
  )
}

export function StudentDashboard() {
  const { user } = useAuth()
  const now = useNow()
  const overview = useQuery({ queryKey: qk.progress.overview, queryFn: api.progress.overview })
  const attempts = useQuery({ queryKey: qk.attempts.list, queryFn: api.attempts.list })
  const start = useStartChapterTest()

  if (overview.isPending) {
    return (
      <StudentPage>
        <PageSkeleton />
      </StudentPage>
    )
  }
  if (overview.isError) {
    return (
      <StudentPage>
        <div className="card-brand">
          <ErrorState onRetry={() => overview.refetch()} />
        </div>
      </StudentPage>
    )
  }
  const o = overview.data

  return (
    <StudentPage className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-heading text-[15px] text-ink-2">{greeting(now)},</p>
          <h1 className="text-h2">{user?.name ?? "শিক্ষার্থী"}</h1>
        </div>
        <p className="inline-flex items-center gap-2 rounded-full bg-orange-tint px-3.5 py-1.5 font-heading text-sm font-semibold text-orange-text">
          <Flame aria-hidden="true" className="size-4" />
          টানা <span className="num">{toBnDigits(o.streakDays)}</span> দিন পরীক্ষা দিচ্ছো
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <NextLiveExam />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <Link href="/leaderboard" className="card-brand card-hover flex items-center gap-4 p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ink text-white">
              <Trophy aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-heading text-sm font-semibold text-ink-2">এই সপ্তাহের র‍্যাংক</span>
              <span className="num block text-3xl font-extrabold">{o.rank ? `#${toBnDigits(o.rank)}` : "—"}</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-5 text-ink-2" />
          </Link>
          <div className="card-brand p-5">
            <p className="font-heading text-sm font-semibold text-ink-2">মোট পরীক্ষা</p>
            <p className="num text-3xl font-extrabold">{toBnDigits(o.testsTaken)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section aria-labelledby="accuracy-title" className="card-brand space-y-4 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="accuracy-title" className="font-heading text-lg font-bold">
              সামগ্রিক নির্ভুলতা
            </h2>
            <Link href="/progress" className="rounded-sm text-sm font-semibold text-orange-text hover:underline">
              বিস্তারিত
            </Link>
          </div>
          <Ruler
            value={o.accuracy}
            majors={["০%", "২৫%", "৫০%", "৭৫%", "১০০%"]}
            minorPerGap={4}
            label={bnPercent(o.accuracy)}
            aria-label="সামগ্রিক নির্ভুলতা"
          />
        </section>

        <section aria-labelledby="continue-title" className="card-brand flex flex-col gap-4 p-5 sm:p-6">
          <h2 id="continue-title" className="font-heading text-lg font-bold">
            শেষ অধ্যায় চালিয়ে যাও
          </h2>
          {o.lastChapter ? (
            <>
              <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-al-0 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                  <SubjectIcon name={o.lastChapter.subject.icon} className="size-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm text-ink-2">{o.lastChapter.subject.name}</p>
                  <p className="font-heading text-lg font-bold">
                    অধ্যায় {toBnDigits(o.lastChapter.number)}: {o.lastChapter.name}
                  </p>
                </div>
              </div>
              <div className="mt-auto flex flex-wrap gap-3">
                <Button
                  variant="dark"
                  disabled={start.isPending}
                  onClick={() => o.lastChapter && start.mutate({ chapterId: o.lastChapter.id, kind: "quick" })}
                >
                  {start.isPending ? "খোলা হচ্ছে…" : "কুইক টেস্ট দাও"}
                </Button>
                <Button asChild variant="outline">
                  <Link href={`/chapters/${o.lastChapter.id}`}>অধ্যায় দেখো</Link>
                </Button>
              </div>
            </>
          ) : (
            <EmptyState compact title="এখনো কোনো অধ্যায় শুরু করোনি" action={<Button asChild><Link href="/subjects">বিষয় বেছে নাও</Link></Button>} />
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section aria-labelledby="weak-title" className="space-y-3">
          <h2 id="weak-title" className="font-heading text-lg font-bold">
            যেসব টপিকে আরও সময় দাও
          </h2>
          {o.weakTopics.length === 0 ? (
            <div className="card-brand">
              <EmptyState compact title="দুর্বল টপিক নেই" description="আরও পরীক্ষা দিলে এখানে হিসাব দেখাবে।" />
            </div>
          ) : (
            <ul className="card-brand divide-y divide-al-2">
              {o.weakTopics.map((t) => (
                <li key={t.topicId}>
                  <Link href={`/chapters/${t.chapter.id}`} className="block space-y-2 px-5 py-4 transition-colors hover:bg-al-0">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-heading font-semibold">{t.topic.name}</span>
                      <span className={cn("num text-sm font-bold", t.accuracy < 0.5 ? "text-danger" : "text-warn")}>{bnPercent(t.accuracy)}</span>
                    </span>
                    <span className="block text-xs text-ink-2">{t.chapter.name}</span>
                    <Ruler size="sm" decorative value={t.accuracy} majors={5} minorPerGap={1} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-title" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="recent-title" className="font-heading text-lg font-bold">
              সাম্প্রতিক ফলাফল
            </h2>
            <Link href="/history" className="rounded-sm text-sm font-semibold text-orange-text hover:underline">
              সব দেখো
            </Link>
          </div>
          {attempts.isPending ? (
            <ListSkeleton rows={3} />
          ) : attempts.isError ? (
            <div className="card-brand">
              <ErrorState compact onRetry={() => attempts.refetch()} />
            </div>
          ) : attempts.data.length === 0 ? (
            <div className="card-brand">
              <EmptyState compact title="এখনো কোনো পরীক্ষা দাওনি" action={<Button asChild><Link href="/subjects">প্রথম টেস্ট দাও</Link></Button>} />
            </div>
          ) : (
            <AttemptRows attempts={attempts.data.slice(0, 3)} />
          )}
        </section>
      </div>
    </StudentPage>
  )
}
