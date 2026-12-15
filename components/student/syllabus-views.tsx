"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Clock, PlayCircle } from "lucide-react"
import {
  CardGridSkeleton,
  EmptyState,
  ErrorState,
  ListSkeleton,
  MasteryBadge,
  PageSkeleton,
  Ruler,
  SegTabs,
  SubjectIcon,
} from "@/components/brand"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/providers"
import { AttemptRows, TEST_KINDS, useStartChapterTest } from "@/components/exam/shared"
import { PageHeader, StudentPage } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, formatBnDuration, toBnDigits } from "@/lib/bn"
import { masteryFromAccuracy } from "@/lib/mastery"
import { cn } from "@/lib/utils"
import type { Level } from "@/types/syllabus"

const LEVELS = [
  { value: "ssc", label: "SSC" },
  { value: "hsc", label: "HSC" },
] as const

/* ------------------------------------------------------------------ */
/* Page 8: Subjects                                                    */
/* ------------------------------------------------------------------ */
export function SubjectsView() {
  const { user } = useAuth()
  const [picked, setPicked] = React.useState<Level | null>(null)
  const level: Level = picked ?? user?.level ?? "ssc"
  const subjects = useQuery({ queryKey: qk.syllabus.subjects(level), queryFn: () => api.syllabus.subjects(level) })
  const overview = useQuery({ queryKey: qk.progress.overview, queryFn: api.progress.overview })
  const accuracyOf = (id: string) => overview.data?.subjects.find((s) => s.subjectId === id)

  return (
    <StudentPage>
      <PageHeader
        title="বিষয়"
        lead="বিষয় বেছে নাও, তারপর অধ্যায় ধরে টেস্ট দাও।"
        actions={<SegTabs aria-label="স্তর" items={LEVELS} value={level} onValueChange={setPicked} panelIdPrefix="subj" />}
      />
      <div id={`subj-${level}`} role="tabpanel" aria-labelledby={`subj-tab-${level}`}>
        {subjects.isPending ? (
          <CardGridSkeleton count={6} />
        ) : subjects.isError ? (
          <div className="card-brand">
            <ErrorState onRetry={() => subjects.refetch()} />
          </div>
        ) : subjects.data.length === 0 ? (
          <div className="card-brand">
            <EmptyState title="এই স্তরের বিষয় শীঘ্রই যোগ হবে" />
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.data.map((s) => {
              const p = accuracyOf(s.id)
              return (
                <li key={s.id}>
                  <Link href={`/subjects/${s.id}`} className="card-brand card-hover flex h-full flex-col gap-4 p-5">
                    <span className="flex items-center gap-4">
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-al-0 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                        <SubjectIcon name={s.icon} className="size-6" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-heading text-lg leading-snug font-bold">{s.name}</span>
                        <span className="text-sm text-ink-2">
                          <span className="num">{toBnDigits(s.chapterCount)}</span>টি অধ্যায়
                          {p ? ` · ${toBnDigits(p.testsTaken)}টি টেস্ট` : ""}
                        </span>
                      </span>
                    </span>
                    {p ? (
                      <span className="mt-auto block">
                        <span className="mb-1 flex justify-between text-sm">
                          <span className="text-ink-2">নির্ভুলতা</span>
                          <span className="num font-bold">{bnPercent(p.accuracy)}</span>
                        </span>
                        <Ruler size="sm" decorative value={p.accuracy} majors={5} minorPerGap={1} />
                      </span>
                    ) : (
                      <span className="mt-auto text-sm text-ink-2">এখনো টেস্ট দাওনি</span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </StudentPage>
  )
}

/* ------------------------------------------------------------------ */
/* Page 9: Chapter list of one subject                                  */
/* ------------------------------------------------------------------ */
export function ChapterListView() {
  const { subjectId } = useParams<{ subjectId: string }>()
  const subject = useQuery({ queryKey: qk.syllabus.subject(subjectId), queryFn: () => api.syllabus.subject(subjectId) })
  const chapters = useQuery({ queryKey: qk.syllabus.chapters(subjectId), queryFn: () => api.syllabus.chapters(subjectId) })
  const progress = useQuery({ queryKey: qk.progress.chapters(subjectId), queryFn: () => api.progress.chapters(subjectId) })
  const start = useStartChapterTest()

  if (subject.isPending || chapters.isPending) {
    return (
      <StudentPage>
        <PageSkeleton />
      </StudentPage>
    )
  }
  if (subject.isError || chapters.isError) {
    return (
      <StudentPage>
        <div className="card-brand">
          <ErrorState
            title={subject.error?.message ?? "তথ্য আনতে সমস্যা হয়েছে"}
            onRetry={() => {
              void subject.refetch()
              void chapters.refetch()
            }}
          />
        </div>
      </StudentPage>
    )
  }

  return (
    <StudentPage>
      <PageHeader
        back={{ href: "/subjects", label: "সব বিষয়" }}
        title={subject.data.name}
        lead={`${toBnDigits(chapters.data.length)}টি অধ্যায় · ${subject.data.level.toUpperCase()}`}
      />
      {chapters.data.length === 0 ? (
        <div className="card-brand">
          <EmptyState title="এই বিষয়ের অধ্যায় শীঘ্রই যোগ হবে" />
        </div>
      ) : (
        <ol className="space-y-3">
          {chapters.data.map((c) => {
            const p = progress.data?.find((x) => x.chapterId === c.id)
            const starting = start.isPending && start.variables?.chapterId === c.id
            return (
              <li key={c.id} className="card-brand flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-5">
                <span className="num flex size-10 shrink-0 items-center justify-center rounded-full bg-al-0 text-sm font-bold shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                  {toBnDigits(c.number)}
                </span>
                <Link href={`/chapters/${c.id}`} className="min-w-0 flex-1 basis-48 rounded-sm">
                  <span className="block font-heading text-lg leading-snug font-bold hover:underline">{c.name}</span>
                  <span className="text-sm text-ink-2">
                    {p ? `${toBnDigits(p.testsTaken)}টি টেস্ট · নির্ভুলতা ${bnPercent(p.accuracy)}` : "এখনো টেস্ট দাওনি"}
                  </span>
                </Link>
                <span className="flex items-center gap-3 max-sm:w-full max-sm:justify-between max-sm:pl-14">
                  {p ? <MasteryBadge level={p.mastery} /> : progress.isPending ? null : <span className="text-xs text-ink-2">—</span>}
                  <Button
                    size="sm"
                    variant="dark"
                    disabled={start.isPending}
                    onClick={() => start.mutate({ chapterId: c.id, kind: "quick" })}
                    aria-label={`${c.name}: কুইক টেস্ট`}
                  >
                    {starting ? "খোলা হচ্ছে…" : "কুইক টেস্ট"}
                  </Button>
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </StudentPage>
  )
}

/* ------------------------------------------------------------------ */
/* Page 10: Chapter detail                                              */
/* ------------------------------------------------------------------ */
export function ChapterDetailView() {
  const { chapterId } = useParams<{ chapterId: string }>()
  const chapter = useQuery({ queryKey: qk.syllabus.chapter(chapterId), queryFn: () => api.syllabus.chapter(chapterId) })
  const subjectId = chapter.data?.subjectId
  const subject = useQuery({
    queryKey: qk.syllabus.subject(subjectId ?? ""),
    queryFn: () => api.syllabus.subject(subjectId ?? ""),
    enabled: !!subjectId,
  })
  const topics = useQuery({ queryKey: qk.syllabus.topics(chapterId), queryFn: () => api.syllabus.topics(chapterId) })
  const topicProgress = useQuery({ queryKey: qk.progress.topics(chapterId), queryFn: () => api.progress.topics(chapterId) })
  const attempts = useQuery({ queryKey: qk.attempts.list, queryFn: api.attempts.list })
  const videos = useQuery({ queryKey: qk.videos.list({ chapterId }), queryFn: () => api.videos.list({ chapterId }) })
  const start = useStartChapterTest()

  if (chapter.isPending) {
    return (
      <StudentPage>
        <PageSkeleton />
      </StudentPage>
    )
  }
  if (chapter.isError) {
    return (
      <StudentPage>
        <div className="card-brand">
          <ErrorState title={chapter.error.message} onRetry={() => chapter.refetch()} />
        </div>
      </StudentPage>
    )
  }
  const c = chapter.data
  const mine = attempts.data?.filter((a) => a.exam.chapterIds.includes(c.id)) ?? []

  return (
    <StudentPage className="space-y-8">
      <PageHeader
        back={{ href: `/subjects/${c.subjectId}`, label: subject.data?.name ?? "অধ্যায়ের তালিকা" }}
        title={
          <>
            <span className="num mr-2 text-ink-2">{toBnDigits(c.number)}.</span>
            {c.name}
          </>
        }
      />

      <section aria-labelledby="tests-title">
        <h2 id="tests-title" className="text-h3 mb-4">
          টেস্ট বেছে নাও
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {TEST_KINDS.map((t, i) => {
            const starting = start.isPending && start.variables?.kind === t.kind
            return (
              <li key={t.kind} className={cn("card-brand flex flex-col gap-3 p-5", i === 0 && "shadow-[0_1px_0_rgb(0_0_0/0.06),inset_0_0_0_2px_var(--color-peach)]")}>
                <p className="font-heading text-xs font-semibold text-orange-text">{t.meta}</p>
                <h3 className="text-h3">{t.title}</h3>
                <p className="text-[15px] text-ink-2">{t.text}</p>
                <Button
                  variant="dark"
                  className="mt-auto"
                  disabled={start.isPending}
                  onClick={() => start.mutate({ chapterId: c.id, kind: t.kind })}
                  aria-label={`${t.title} শুরু করো`}
                >
                  {starting ? "খোলা হচ্ছে…" : "শুরু করো"}
                  <ArrowRight aria-hidden="true" />
                </Button>
              </li>
            )
          })}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section aria-labelledby="topics-title" className="space-y-4">
          <h2 id="topics-title" className="text-h3">
            টপিক অনুযায়ী নির্ভুলতা
          </h2>
          {topics.isPending ? (
            <ListSkeleton rows={4} />
          ) : topics.isError ? (
            <div className="card-brand">
              <ErrorState compact onRetry={() => topics.refetch()} />
            </div>
          ) : topics.data.length === 0 ? (
            <div className="card-brand">
              <EmptyState compact title="টপিক যোগ হয়নি" />
            </div>
          ) : (
            <ul className="card-brand divide-y divide-al-2">
              {topics.data.map((t) => {
                const p = topicProgress.data?.find((x) => x.topicId === t.id)
                return (
                  <li key={t.id} className="space-y-2 px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-heading font-semibold">{t.name}</span>
                      {p ? (
                        <span className="flex items-center gap-2">
                          <span className="num text-sm font-bold">{bnPercent(p.accuracy)}</span>
                          <MasteryBadge level={masteryFromAccuracy(p.accuracy)} />
                        </span>
                      ) : (
                        <span className="text-sm text-ink-2">এখনো হিসাব নেই</span>
                      )}
                    </div>
                    {p && <Ruler size="sm" decorative value={p.accuracy} majors={5} minorPerGap={1} />}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <div className="space-y-8">
          <section aria-labelledby="history-title" className="space-y-4">
            <h2 id="history-title" className="text-h3">
              এই অধ্যায়ে তোমার পরীক্ষা
            </h2>
            {attempts.isPending ? (
              <ListSkeleton rows={2} />
            ) : attempts.isError ? (
              <div className="card-brand">
                <ErrorState compact onRetry={() => attempts.refetch()} />
              </div>
            ) : mine.length === 0 ? (
              <div className="card-brand">
                <EmptyState compact title="এই অধ্যায়ে এখনো পরীক্ষা দাওনি" description="উপরের কুইক টেস্ট দিয়ে শুরু করো।" />
              </div>
            ) : (
              <AttemptRows attempts={mine} />
            )}
          </section>

          <section aria-labelledby="videos-title" className="space-y-4">
            <h2 id="videos-title" className="text-h3">
              ভিডিও ক্লাস
            </h2>
            {videos.isPending ? (
              <ListSkeleton rows={1} />
            ) : videos.isError ? (
              <div className="card-brand">
                <ErrorState compact onRetry={() => videos.refetch()} />
              </div>
            ) : videos.data.length === 0 ? (
              <div className="card-brand">
                <EmptyState compact title="এই অধ্যায়ের ভিডিও শীঘ্রই আসবে" />
              </div>
            ) : (
              <ul className="card-brand divide-y divide-al-2">
                {videos.data.map((v) => (
                  <li key={v.id}>
                    <Link href={`/videos/${v.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-al-0">
                      <PlayCircle aria-hidden="true" className="size-6 shrink-0 text-orange" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-heading font-semibold">{v.title}</span>
                        <span className="flex items-center gap-1 text-xs text-ink-2">
                          <Clock aria-hidden="true" className="size-3" />
                          {formatBnDuration(v.durationSec)} · {v.teacherName}
                        </span>
                      </span>
                      {v.watched && <span className="text-xs font-semibold text-success">দেখা হয়েছে</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </StudentPage>
  )
}
