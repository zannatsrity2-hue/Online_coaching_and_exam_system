"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight } from "lucide-react"
import { CardGridSkeleton, EmptyState, ErrorState, SegTabs, SubjectIcon } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { SectionHeading } from "@/components/sections/section-heading"
import { hasWebGL } from "@/components/sections/hero/webgl"
import { siteConfig } from "@/config/site"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { Level, Subject } from "@/types/syllabus"
import type { DeckCard } from "./deck-scene"

const LEVELS = [
  { value: "ssc", label: "SSC" },
  { value: "hsc", label: "HSC" },
] as const

// three.js loads only with this chunk, and only once the section is near the viewport.
const DeckCanvas = dynamic(() => import("./deck-canvas"), { ssr: false })

const chaptersLabel = (s: Subject) => `${toBnDigits(s.chapterCount)}টি অধ্যায়`

/**
 * "তোমার স্তর বেছে নাও": SSC / HSC switch and a 3D flashcard deck, one card per subject
 * (SSC: board book covers; HSC: spinning 3D models). Subject chips and an orange CTA follow the
 * front card. The server HTML, browsers without WebGL and reduced motion get the subject card grid
 * (with cover thumbnails for SSC) instead.
 */
export function SubjectsSection() {
  const sectionRef = React.useRef<HTMLElement>(null)
  const [level, setLevel] = React.useState<Level>("ssc")
  const [front, setFront] = React.useState(0)
  const [announce, setAnnounce] = React.useState("")
  const [mode, setMode] = React.useState<"grid" | "3d">("grid")
  const q = useQuery({ queryKey: qk.syllabus.subjects(level), queryFn: () => api.syllabus.subjects(level) })
  const subjects = React.useMemo(() => q.data ?? [], [q.data])

  // Upgrade to the 3D deck when the section comes near the viewport and the browser is idle.
  React.useEffect(() => {
    const el = sectionRef.current
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || !hasWebGL()) return
    let idle: number | undefined
    let timeout: ReturnType<typeof setTimeout> | undefined
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        const go = () => setMode("3d")
        if ("requestIdleCallback" in window) idle = requestIdleCallback(go, { timeout: 2000 })
        else timeout = setTimeout(go, 600)
      },
      { rootMargin: "300px" }
    )
    io.observe(el)
    return () => {
      io.disconnect()
      if (idle !== undefined) cancelIdleCallback(idle)
      clearTimeout(timeout)
    }
  }, [])

  const cards = React.useMemo<DeckCard[]>(
    () =>
      subjects.map((s) => ({
        id: s.id,
        levelLabel: s.level.toUpperCase(),
        name: s.name,
        chapters: chaptersLabel(s),
        cover: s.level === "ssc" ? siteConfig.bookCovers[s.id] : undefined,
        model: s.level === "hsc",
      })),
    [subjects]
  )
  const current = subjects[Math.min(front, subjects.length - 1)]

  function changeLevel(next: Level) {
    setLevel(next)
    setFront(0)
  }
  function pick(i: number) {
    setFront(i)
    setAnnounce(`সামনে: ${subjects[i]?.name ?? ""}`)
  }
  const onSceneFront = React.useCallback(
    (i: number, byUser: boolean) => {
      setFront(i)
      // Announce only what the user changed, never auto-play.
      if (byUser) setAnnounce(`সামনে: ${subjects[i]?.name ?? ""}`)
    },
    [subjects]
  )
  const onFail = React.useCallback(() => setMode("grid"), [])
  const deck = mode === "3d" && q.isSuccess && subjects.length > 0

  return (
    <section ref={sectionRef} id="subjects" aria-labelledby="subjects-title" className="scroll-mt-4 bg-al-2/60">
      <div className="container-site section-y">
        <div
          className={cn(
            "grid grid-cols-1 gap-8",
            deck && "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-10"
          )}
        >
          <div>
            <SectionHeading
              id="subjects-title"
              eyebrow="বিষয়ভিত্তিক টেস্ট"
              title="তোমার স্তর বেছে নাও"
              lead="প্রতিটি বিষয়ের অধ্যায় ধরে কুইক টেস্ট, পূর্ণ অধ্যায় টেস্ট আর বোর্ড প্রশ্ন।"
              className="mb-6 md:mb-6"
            />
            <SegTabs aria-label="স্তর" items={LEVELS} value={level} onValueChange={changeLevel} panelIdPrefix="subjects" />

            {deck && current && (
              <>
                <div role="group" aria-label="বিষয় বেছে নাও" className="mt-6 flex flex-wrap gap-2">
                  {subjects.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={i === front}
                      onClick={() => pick(i)}
                      className={cn(
                        "min-h-[42px] rounded-seg px-4 py-2 font-heading text-[15px] font-semibold transition-colors duration-200",
                        i === front ? "bg-ink text-white" : "bg-surface text-ink-2 shadow-card hover:text-ink"
                      )}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
                <Button asChild variant="orange" className="mt-6 h-auto max-w-full whitespace-normal">
                  <Link href={`/subjects/${current.id}`}>
                    {current.name} টেস্ট শুরু করো <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </>
            )}
            <p aria-live="polite" className="sr-only">
              {announce}
            </p>
          </div>

          <div id={`subjects-${level}`} role="tabpanel" aria-labelledby={`subjects-tab-${level}`}>
            {q.isPending ? (
              <CardGridSkeleton count={6} />
            ) : q.isError ? (
              <div className="card-brand">
                <ErrorState compact onRetry={() => q.refetch()} />
              </div>
            ) : subjects.length === 0 ? (
              <div className="card-brand">
                <EmptyState compact title="এই স্তরের বিষয় শীঘ্রই যোগ হবে" />
              </div>
            ) : deck && current ? (
              <div className="relative h-[420px] lg:h-[min(600px,70vh)]">
                <DeckCanvas cards={cards} front={front} onFrontChange={onSceneFront} onFail={onFail} />
                <p
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2 left-1/2 max-w-[94%] -translate-x-1/2 truncate rounded-full bg-surface px-4 py-1.5 font-heading text-sm font-semibold text-ink shadow-card"
                >
                  {current.name} · {chaptersLabel(current)} · কার্ডে ক্লিক করো
                </p>
              </div>
            ) : (
              <SubjectGrid subjects={subjects} />
            )}
          </div>
        </div>

        <div className="card-brand mt-8 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-heading text-xl font-bold">কোথা থেকে শুরু করবে বুঝতে পারছো না?</p>
            <p className="text-[15px] text-ink-2">রেজিস্টার করে একটা ফ্রি মডেল টেস্ট দাও, ফলাফলই দেখিয়ে দেবে।</p>
          </div>
          <Button asChild variant="orange" className="shrink-0">
            <Link href="/register">
              ফ্রি মডেল টেস্ট দাও <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

/** Fallback (server HTML, no WebGL, reduced motion): subject cards; SSC cards show a book cover thumbnail. */
function SubjectGrid({ subjects }: { subjects: Subject[] }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {subjects.map((s) => {
        const cover = s.level === "ssc" ? siteConfig.bookCovers[s.id] : undefined
        return (
          <li key={s.id}>
            <Link href={`/subjects/${s.id}`} className="group card-brand card-hover flex h-full items-center gap-4 p-5">
              {cover ? (
                <Image
                  src={cover}
                  alt=""
                  width={40}
                  height={54}
                  loading="lazy"
                  className="h-[54px] w-10 shrink-0 rounded-[4px] object-cover shadow-card"
                />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-al-0 text-ink shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                  <SubjectIcon name={s.icon} className="size-6" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-lg leading-snug font-bold">{s.name}</span>
                <span className="text-sm text-ink-2">
                  <span className="num">{toBnDigits(s.chapterCount)}</span>টি অধ্যায়
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 font-heading text-sm font-semibold text-orange-text">
                <span className="hidden sm:inline">টেস্ট শুরু করো</span>
                <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
