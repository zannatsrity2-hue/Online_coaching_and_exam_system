"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ArrowRight, Check, Clock, Play } from "lucide-react"
import { CardGridSkeleton, EmptyState, ErrorState, PageSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAuth } from "@/components/providers"
import { useStartChapterTest } from "@/components/exam/shared"
import { PageHeader, StudentPage } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDuration } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { Video } from "@/types/video"

/** Thumbnail from YouTube when the teacher has added a link; otherwise a brand placeholder. */
function Thumb({ v, className }: { v: Video; className?: string }) {
  return (
    <span className={cn("relative block aspect-video overflow-hidden rounded-[10px] bg-ink", className)}>
      {v.youtubeId ? (
        // YouTube's own thumbnail host; plain img avoids configuring remote image domains.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true" className="absolute inset-x-4 bottom-3 h-1 rounded-full bg-white/15" />
      )}
      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-orange text-white shadow-lg">
          <Play className="ml-0.5 size-5" fill="currentColor" />
        </span>
      </span>
      {v.watched && (
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-success-tint px-2 py-0.5 font-heading text-xs font-semibold text-success">
          <Check aria-hidden="true" className="size-3.5" /> দেখা হয়েছে
        </span>
      )}
      <span className="num absolute right-2 bottom-2 rounded bg-ink/80 px-1.5 py-0.5 text-xs text-white">{formatBnDuration(v.durationSec)}</span>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Page 20: video classes                                               */
/* ------------------------------------------------------------------ */
export function VideosView() {
  const { user } = useAuth()
  const level = user?.level ?? "ssc"
  const [subject, setSubject] = React.useState("all")
  const [chapter, setChapter] = React.useState("all")
  const [watch, setWatch] = React.useState<"all" | "unwatched" | "watched">("all")
  const subjects = useQuery({ queryKey: qk.syllabus.subjects(level), queryFn: () => api.syllabus.subjects(level) })
  const filters = { subjectId: subject === "all" ? undefined : subject, chapterId: chapter === "all" ? undefined : chapter }
  const videos = useQuery({ queryKey: qk.videos.list(filters), queryFn: () => api.videos.list(filters) })

  const list = (videos.data ?? []).filter((v) => watch === "all" || (watch === "watched" ? v.watched : !v.watched))
  const subjectIds = [...new Set(list.map((v) => v.subjectId))]
  const chapterQueries = useQueries({
    queries: [...new Set([...subjectIds, ...(subject === "all" ? [] : [subject])])].map((id) => ({
      queryKey: qk.syllabus.chapters(id),
      queryFn: () => api.syllabus.chapters(id),
    })),
  })
  const chapters = chapterQueries.flatMap((cq) => cq.data ?? [])
  const chapterName = (id: string) => chapters.find((c) => c.id === id)?.name ?? ""
  const subjectName = (id: string) => subjects.data?.find((s) => s.id === id)?.name ?? ""
  const subjectChapters = subject === "all" ? [] : chapters.filter((c) => c.subjectId === subject)

  return (
    <StudentPage>
      <PageHeader title="ভিডিও ক্লাস" lead="অধ্যায় ধরে সাজানো ক্লাস। দেখা শেষ হলে পাশেই সেই অধ্যায়ের টেস্ট।" />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label htmlFor="v-subject" className="sr-only">
          বিষয়
        </label>
        <Select
          value={subject}
          onValueChange={(v) => {
            setSubject(v)
            setChapter("all")
          }}
        >
          <SelectTrigger id="v-subject" size="sm" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব বিষয়</SelectItem>
            {subjects.data?.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label htmlFor="v-chapter" className="sr-only">
          অধ্যায়
        </label>
        <Select value={chapter} onValueChange={setChapter} disabled={subject === "all"}>
          <SelectTrigger id="v-chapter" size="sm" className="w-56 max-w-full">
            <SelectValue placeholder="আগে বিষয় বেছে নাও" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব অধ্যায়</SelectItem>
            {subjectChapters.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label htmlFor="v-watch" className="sr-only">
          দেখা হয়েছে কি না
        </label>
        <Select value={watch} onValueChange={(v) => setWatch(v as typeof watch)}>
          <SelectTrigger id="v-watch" size="sm" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব ভিডিও</SelectItem>
            <SelectItem value="unwatched">দেখা হয়নি</SelectItem>
            <SelectItem value="watched">দেখা হয়েছে</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {videos.isPending ? (
        <CardGridSkeleton count={6} />
      ) : videos.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => videos.refetch()} />
        </div>
      ) : list.length === 0 ? (
        <div className="card-brand">
          <EmptyState title="এখানে কোনো ভিডিও নেই" description="অন্য বিষয় বা অধ্যায় বেছে দেখো। নতুন ক্লাস যোগ হলে এখানে আসবে।" />
        </div>
      ) : (
        <div className="space-y-8">
          {subjectIds.map((sid) => (
            <section key={sid} aria-labelledby={`vs-${sid}`} className="space-y-3">
              <h2 id={`vs-${sid}`} className="text-h3">
                {subjectName(sid) || "বিষয়"}
              </h2>
              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {list
                  .filter((v) => v.subjectId === sid)
                  .map((v) => (
                    <li key={v.id}>
                      <Link href={`/videos/${v.id}`} className="card-brand card-hover flex h-full flex-col gap-3 p-3">
                        <Thumb v={v} />
                        <span className="space-y-1 px-1 pb-1">
                          <span className="block font-heading font-bold leading-snug">{v.title}</span>
                          <span className="block text-sm text-ink-2">{chapterName(v.chapterId)}</span>
                          <span className="block text-xs text-ink-2">{v.teacherName}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </StudentPage>
  )
}

/* ------------------------------------------------------------------ */
/* Page 21: video player                                                */
/* ------------------------------------------------------------------ */
export function VideoPlayerView() {
  const { videoId } = useParams<{ videoId: string }>()
  const qc = useQueryClient()
  const v = useQuery({ queryKey: qk.videos.detail(videoId), queryFn: () => api.videos.get(videoId) })
  const chapterId = v.data?.chapterId ?? ""
  const subjectId = v.data?.subjectId ?? ""
  const chapter = useQuery({ queryKey: qk.syllabus.chapter(chapterId), queryFn: () => api.syllabus.chapter(chapterId), enabled: !!chapterId })
  const related = useQuery({ queryKey: qk.videos.list({ subjectId }), queryFn: () => api.videos.list({ subjectId }), enabled: !!subjectId })
  const start = useStartChapterTest()
  const watched = useMutation({
    mutationFn: (value: boolean) => api.videos.setWatched(videoId, value),
    onSuccess: (updated) => {
      qc.setQueryData(qk.videos.detail(videoId), updated)
      void qc.invalidateQueries({ queryKey: qk.videos.all })
      toast.success(updated.watched ? "দেখা হয়েছে হিসেবে চিহ্নিত" : "চিহ্ন সরানো হয়েছে")
    },
    onError: () => toast.error("সেভ করা যায়নি"),
  })

  if (v.isPending) {
    return (
      <StudentPage>
        <PageSkeleton />
      </StudentPage>
    )
  }
  if (v.isError) {
    return (
      <StudentPage>
        <div className="card-brand">
          <ErrorState title={v.error.message} onRetry={() => v.refetch()} />
        </div>
      </StudentPage>
    )
  }

  const video = v.data
  const others = (related.data ?? []).filter((x) => x.id !== video.id).slice(0, 4)

  return (
    <StudentPage>
      <PageHeader back={{ href: "/videos", label: "সব ভিডিও" }} title={video.title} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <div className="overflow-hidden rounded-card bg-ink shadow-card">
            {video.youtubeId ? (
              <iframe
                title={video.title}
                src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0`}
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="aspect-video w-full border-0"
              />
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center gap-3 p-6 text-center text-white">
                <span className="flex size-14 items-center justify-center rounded-full bg-orange">
                  <Play aria-hidden="true" className="ml-0.5 size-6" fill="currentColor" />
                </span>
                <p className="font-heading text-lg font-bold">ভিডিও লিংক এখনো যোগ হয়নি</p>
                <p className="text-sm text-white/70">শিক্ষক YouTube লিংক যোগ করলে এখানে চলবে।</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-2">
            <span>{video.teacherName}</span>
            {chapter.data && (
              <Link href={`/chapters/${chapter.data.id}`} className="rounded-sm font-semibold text-orange-text hover:underline">
                {chapter.data.name}
              </Link>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock aria-hidden="true" className="size-4" /> {formatBnDuration(video.durationSec)}
            </span>
          </div>

          <section aria-labelledby="notes-title" className="card-brand space-y-2 p-5">
            <h2 id="notes-title" className="text-h3">
              নোট
            </h2>
            <p className="text-[15px] whitespace-pre-wrap text-ink-2">{video.notes || "এই ক্লাসের জন্য কোনো নোট নেই।"}</p>
          </section>
        </div>

        <aside className="space-y-5">
          <div className="card-brand space-y-3 p-5">
            <p className="font-heading text-lg font-bold">ক্লাস দেখা শেষ?</p>
            <p className="text-sm text-ink-2">এখনই এই অধ্যায়ের কুইক টেস্ট দিয়ে দেখো কতটা মনে আছে।</p>
            <Button
              variant="orange"
              className="w-full"
              disabled={start.isPending}
              onClick={() => start.mutate({ chapterId: video.chapterId, kind: "quick" })}
            >
              {start.isPending ? "খোলা হচ্ছে…" : "এই অধ্যায়ের টেস্ট দাও"}
              <ArrowRight aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              className="w-full"
              aria-pressed={!!video.watched}
              disabled={watched.isPending}
              onClick={() => watched.mutate(!video.watched)}
            >
              <Check aria-hidden="true" className={cn(video.watched ? "text-success" : "text-ink-2")} />
              {video.watched ? "দেখা হয়েছে" : "দেখা হয়েছে হিসেবে চিহ্নিত করো"}
            </Button>
          </div>

          {others.length > 0 && (
            <section aria-labelledby="more-title" className="space-y-3">
              <h2 id="more-title" className="font-heading font-bold">
                আরও ক্লাস
              </h2>
              <ul className="space-y-3">
                {others.map((o) => (
                  <li key={o.id}>
                    <Link href={`/videos/${o.id}`} className="card-brand card-hover grid grid-cols-[120px_1fr] gap-3 p-2.5">
                      <Thumb v={o} />
                      <span className="min-w-0 py-1">
                        <span className="line-clamp-2 block font-heading text-sm font-semibold">{o.title}</span>
                        <span className="text-xs text-ink-2">{formatBnDuration(o.durationSec)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </StudentPage>
  )
}
