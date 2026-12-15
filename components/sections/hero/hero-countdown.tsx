"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Countdown, Ruler, SegTabs, useNow } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { siteConfig, type HeroExam } from "@/config/site"
import { bnMonth, splitCountdown, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import { hasWebGL } from "./webgl"

/**
 * 2D digits: shown first, while three.js loads, and permanently on phones (below `sm`, 640px),
 * when WebGL is missing or when motion is reduced.
 */
function Fallback({ target, label }: { target: string; label: string }) {
  return (
    <div className="flex items-center justify-center px-4 sm:absolute sm:inset-0">
      <Countdown target={target} size="lg" srPrefix={`${label} শুরু হতে বাকি`} />
    </div>
  )
}

const HeroCanvas = dynamic(() => import("./hero-canvas"), { ssr: false })

/** Month labels (Bangladesh time) between preparation start and exam day, like the hero's ruler. */
function monthsBetween(start: string, end: string): string[] {
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", year: "numeric", month: "numeric" })
  const index = (iso: string) => {
    const [m, y] = fmt.format(new Date(iso)).split("/").map(Number)
    return y * 12 + (m - 1)
  }
  const out: string[] = []
  for (let k = index(start); k <= index(end); k++) out.push(bnMonth(k % 12, true))
  return out
}

/**
 * Home hero, ported from design/hero-countdown.html: headline, 3D flip counter with gears and
 * drag-to-rotate, ruler with the "today" needle, SSC / HSC / ভর্তি control, CTA and the dates note.
 */
export function HeroCountdown() {
  const [examId, setExamId] = React.useState<HeroExam["id"]>(siteConfig.defaultHeroExam)
  const [mode, setMode] = React.useState<"2d" | "3d">("2d")
  const exam = siteConfig.heroExams.find((e) => e.id === examId) ?? siteConfig.heroExams[0]
  const now = useNow()

  // Upgrade to 3D once the browser is idle, if the screen is at least `sm` (640px) wide, WebGL exists and
  // the user allows motion. Phones keep the 2D digits, so low-end devices never download three.js.
  React.useEffect(() => {
    // Dev only: `?hero3d` forces 3D even on phones or with reduced motion (for testing).
    const force = process.env.NODE_ENV !== "production" && new URLSearchParams(location.search).has("hero3d")
    const phone = matchMedia("(max-width: 639.98px)").matches
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    if ((!force && (phone || reduced)) || !hasWebGL()) return
    const upgrade = () => setMode("3d")
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(upgrade, { timeout: 2500 })
      return () => cancelIdleCallback(id)
    }
    const id = setTimeout(upgrade, 1200)
    return () => clearTimeout(id)
  }, [])

  const months = React.useMemo(() => monthsBetween(exam.start, exam.date), [exam.start, exam.date])
  const a = new Date(exam.start).getTime()
  const b = new Date(exam.date).getTime()
  const pct = now === null ? 0 : Math.min(1, Math.max(0, (now - a) / (b - a)))
  const daysLeft = now === null ? null : splitCountdown(b - now).days

  return (
    <section aria-labelledby="hero-title" className="flex flex-col bg-linear-to-b from-al-0 via-al via-40% to-al-2">
      <div className="container-site pt-6">
        <h1 id="hero-title" className="text-h1 max-w-[760px]">
          <b className="font-extrabold text-orange">{exam.label}</b> পরীক্ষা শুরু হতে বাকি
        </h1>
        <p className="mt-4 max-w-[560px] font-heading text-[17px] text-ink-2">
          প্রতিদিন কত সময় হাতে আছে সেটা চোখের সামনে থাকলে পড়ার রুটিন ঠিক রাখা সহজ হয়। বাকি দিনগুলো ভাগ করে দিচ্ছে আমাদের
          রিভিশন প্ল্যান।
        </p>
      </div>

      <div
        className={cn(
          "relative order-2 w-full sm:order-none sm:h-[min(440px,50vh)] sm:min-h-[300px]",
          mode === "3d" ? "h-[min(440px,50vh)] min-h-[300px]" : "py-8"
        )}
      >
        {mode === "3d" ? (
          <HeroCanvas target={exam.date} label={exam.label} onFail={() => setMode("2d")} />
        ) : (
          <Fallback target={exam.date} label={exam.label} />
        )}
        {mode === "3d" && daysLeft !== null && (
          <p className="sr-only">
            {exam.label} শুরু হতে বাকি {toBnDigits(daysLeft)} দিন
          </p>
        )}
      </div>

      <div className="container-site order-3 pb-10 sm:order-none sm:pb-0">
        <Ruler
          value={pct}
          majors={months}
          minorPerGap={3}
          label={`আজ · প্রস্তুতির ${toBnDigits(Math.round(pct * 100))}% সময় শেষ`}
          aria-label={`${exam.label} প্রস্তুতির সময়`}
        />
      </div>

      <div className="container-site order-1 flex flex-wrap items-center gap-4 pt-6 sm:order-none sm:pt-8 sm:pb-10">
        <SegTabs
          aria-label="কোন পরীক্ষার কাউন্টডাউন দেখবে"
          items={siteConfig.heroExams.map((e) => ({ value: e.id, label: e.label }))}
          value={examId}
          onValueChange={setExamId}
        />
        <Button asChild variant="orange">
          <Link href="/register">
            ফ্রি মডেল টেস্ট দাও <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <span className="font-heading text-[13px] text-ink-2 md:ml-auto">{siteConfig.heroDatesNote}</span>
      </div>
    </section>
  )
}
