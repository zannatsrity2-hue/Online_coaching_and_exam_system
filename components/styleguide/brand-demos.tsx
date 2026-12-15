"use client"

import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import {
  CardGridSkeleton,
  CardSkeleton,
  Countdown,
  EmptyState,
  ErrorState,
  FlipDigits,
  GearDecor,
  ListSkeleton,
  Logo,
  MasteryBadge,
  Ruler,
  SegTabs,
  StatRowSkeleton,
  StatusBadge,
  TableSkeleton,
  useNow,
} from "@/components/brand"
import { Button } from "@/components/ui/button"
import { siteConfig, type HeroExam } from "@/config/site"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnMonth, bnPercent, splitCountdown, toBnDigits } from "@/lib/bn"
import type { Level } from "@/types/syllabus"

export function LogoDemo() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="card-brand flex flex-wrap items-center justify-center gap-6 p-8">
        <Logo href={null} size="lg" />
        <Logo href={null} />
        <Logo href={null} size="sm" />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-6 rounded-card bg-ink p-8">
        <Logo href={null} tone="light" size="lg" />
        <Logo href={null} tone="light" />
        <Logo href={null} tone="light" size="sm" />
      </div>
    </div>
  )
}

/** The hero's segmented control + ruler + countdown, wired together like the original. */
export function HeroLikeDemo() {
  const [exam, setExam] = React.useState<HeroExam["id"]>(siteConfig.defaultHeroExam)
  const e = siteConfig.heroExams.find((x) => x.id === exam) ?? siteConfig.heroExams[0]
  const a = new Date(e.start)
  const b = new Date(e.date)
  const months: string[] = []
  const d = new Date(a)
  while (d <= b) {
    months.push(bnMonth(d.getMonth(), true))
    d.setMonth(d.getMonth() + 1)
  }
  return (
    <div className="space-y-8 rounded-card bg-linear-to-b from-al-0 via-al to-al-2 p-6 shadow-card">
      <SegTabs
        aria-label="পরীক্ষা বেছে নাও"
        items={siteConfig.heroExams.map((x) => ({ value: x.id, label: x.label }))}
        value={exam}
        onValueChange={setExam}
      />
      <p className="text-h2">
        <b className="text-orange">{e.label}</b> পরীক্ষা শুরু হতে বাকি
      </p>
      <Countdown target={e.date} size="lg" srPrefix={`${e.label} শুরু হতে বাকি`} />
      <HeroRuler start={e.start} end={e.date} months={months} />
    </div>
  )
}

function HeroRuler({ start, end, months }: { start: string; end: string; months: string[] }) {
  // Position depends on "now": null during SSR/hydration, the real clock afterwards.
  const now = useNow()
  const a = new Date(start).getTime()
  const b = new Date(end).getTime()
  const pct = now === null ? 0 : Math.min(1, Math.max(0, (now - a) / (b - a)))
  return (
    <Ruler
      value={pct}
      majors={months}
      label={`আজ · প্রস্তুতির ${toBnDigits(Math.round(pct * 100))}% সময় শেষ`}
      aria-label="প্রস্তুতির সময়"
    />
  )
}

export function SegTabsDemo() {
  const [level, setLevel] = React.useState<Level>("ssc")
  const [period, setPeriod] = React.useState<"daily" | "weekly" | "monthly">("weekly")
  return (
    <div className="flex flex-wrap items-center gap-4">
      <SegTabs
        aria-label="স্তর"
        items={[
          { value: "ssc", label: "SSC" },
          { value: "hsc", label: "HSC" },
        ]}
        value={level}
        onValueChange={setLevel}
      />
      <SegTabs
        aria-label="সময়কাল"
        size="sm"
        items={[
          { value: "daily", label: "দৈনিক" },
          { value: "weekly", label: "সাপ্তাহিক" },
          { value: "monthly", label: "মাসিক" },
        ]}
        value={period}
        onValueChange={setPeriod}
      />
    </div>
  )
}

export function RulerDemo() {
  const [v, setV] = React.useState(0.68)
  return (
    <div className="space-y-10">
      <div className="card-brand space-y-4 p-6">
        <label htmlFor="ruler-range" className="font-heading font-semibold">
          নিডলের অবস্থান: <span className="num">{bnPercent(v)}</span>
        </label>
        <input
          id="ruler-range"
          type="range"
          min={0}
          max={100}
          value={Math.round(v * 100)}
          onChange={(e) => setV(Number(e.target.value) / 100)}
          className="w-full accent-orange"
        />
        <Ruler
          value={v}
          majors={["০%", "২০%", "৪০%", "৬০%", "৮০%", "১০০%"]}
          minorPerGap={3}
          label={`নির্ভুলতা ${bnPercent(v)}`}
          aria-label="সামগ্রিক নির্ভুলতা"
        />
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="card-brand space-y-3 p-5">
          <p className="font-heading font-semibold">ছোট সাইজ (কার্ডের ভিতরে)</p>
          <Ruler size="sm" value={0.42} majors={6} minorPerGap={1} label={bnPercent(0.42)} aria-label="অধ্যায়ের নির্ভুলতা" />
        </div>
        <div className="card-brand space-y-3 p-5">
          <p className="font-heading font-semibold">স্টেপ ইন্ডিকেটর (রেজিস্ট্রেশন)</p>
          <Ruler
            size="sm"
            value={0.5}
            majors={["তথ্য", "পড়াশোনা", "রিভিউ"]}
            minorPerGap={5}
            aria-label="রেজিস্ট্রেশনের ধাপ"
            valueText="ধাপ ২, মোট ৩"
          />
        </div>
      </div>
    </div>
  )
}

/** A self-running exam timer that walks through the warn (<5 min) and danger (<1 min) tones. */
function ExamTimerDemo() {
  const [left, setLeft] = React.useState(65)
  React.useEffect(() => {
    const id = setInterval(() => setLeft((s) => (s <= 0 ? 330 : s - 1)), 1000)
    return () => clearInterval(id)
  }, [])
  const { minutes, seconds } = splitCountdown(left * 1000)
  const tone = left < 60 ? "danger" : left < 300 ? "warn" : "default"
  return (
    <div className="space-y-2">
      <FlipDigits
        size="sm"
        tone={tone}
        groups={[
          { value: minutes, label: "মিনিট" },
          { value: seconds, label: "সেকেন্ড" },
        ]}
        aria-label={`বাকি ${toBnDigits(minutes)} মিনিট ${toBnDigits(seconds)} সেকেন্ড`}
      />
      <Button size="xs" variant="outline" onClick={() => setLeft(330)}>
        ৫:৩০ থেকে আবার
      </Button>
    </div>
  )
}

export function FlipDemo() {
  return (
    <div className="space-y-6">
      <div className="card-brand space-y-3 p-6">
        <p className="font-heading font-semibold">লাইভ কাউন্টডাউন (md)</p>
        <Countdown target={siteConfig.heroExams[0].date} srPrefix="SSC ২০২৭ শুরু হতে বাকি" />
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="card-brand space-y-3 p-5">
          <p className="font-heading font-semibold">পরীক্ষার টাইমার (sm, টোন বদলায়)</p>
          <ExamTimerDemo />
        </div>
        <div className="card-brand space-y-3 p-5">
          <p className="font-heading font-semibold">বাংলা অঙ্ক</p>
          <FlipDigits
            size="sm"
            bangla
            groups={[
              { value: 12, label: "ঘণ্টা" },
              { value: 5, label: "মিনিট" },
            ]}
            aria-label="১২ ঘণ্টা ৫ মিনিট"
            role="img"
          />
        </div>
        <div className="space-y-3 rounded-card bg-ink p-5">
          <p className="font-heading font-semibold text-white">ডার্ক ব্যাকগ্রাউন্ডে</p>
          <FlipDigits
            size="sm"
            onDark
            groups={[
              { value: 2, label: "দিন" },
              { value: 14, label: "ঘণ্টা" },
            ]}
            aria-label="২ দিন ১৪ ঘণ্টা"
            role="img"
          />
        </div>
      </div>
    </div>
  )
}

export function BadgeDemo() {
  return (
    <div className="card-brand flex flex-wrap items-center gap-3 p-6">
      <MasteryBadge level="weak" />
      <MasteryBadge level="average" />
      <MasteryBadge level="strong" />
      <span className="mx-2 h-6 w-px bg-al-2" aria-hidden="true" />
      <StatusBadge status="live" />
      <StatusBadge status="upcoming" />
      <StatusBadge status="registration" />
      <StatusBadge status="ended" />
    </div>
  )
}

export function GearDemo() {
  return (
    <div className="card-brand flex flex-wrap items-end gap-6 p-6">
      <GearDecor size={96} teeth={20} tone="steel" spin />
      <GearDecor size={64} teeth={12} tone="orange" spin reverse />
      <GearDecor size={48} teeth={16} tone="ink" />
      <GearDecor size={40} teeth={10} tone="al" />
    </div>
  )
}

export function StateDemos() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="card-brand">
          <EmptyState
            compact
            title="এখনো কোনো পরীক্ষা দাওনি"
            description="একটা অধ্যায় পড়ে কুইক টেস্ট দিয়ে শুরু করো।"
            action={<Button>বিষয় দেখো</Button>}
          />
        </div>
        <div className="card-brand">
          <ErrorState compact onRetry={() => undefined} />
        </div>
      </div>
      <StatRowSkeleton />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <CardSkeleton />
        <ListSkeleton rows={3} />
      </div>
      <TableSkeleton rows={3} />
      <CardGridSkeleton count={3} />
    </div>
  )
}

/** Shows the mock API + React Query path with loading, error and data states. */
export function DataDemo() {
  const [level, setLevel] = React.useState<Level>("ssc")
  const q = useQuery({ queryKey: qk.syllabus.subjects(level), queryFn: () => api.syllabus.subjects(level) })
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SegTabs
          aria-label="স্তর"
          items={[
            { value: "ssc", label: "SSC" },
            { value: "hsc", label: "HSC" },
          ]}
          value={level}
          onValueChange={setLevel}
        />
        <span className="text-sm text-ink-2">
          api.syllabus.subjects() · {siteConfig.features.useMock ? "মক ডেটা (৩০০–৬০০ms দেরি)" : "Django API"}
        </span>
      </div>
      {q.isPending ? (
        <CardGridSkeleton count={3} />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState compact onRetry={() => q.refetch()} />
        </div>
      ) : q.data.length === 0 ? (
        <div className="card-brand">
          <EmptyState compact title="কোনো বিষয় নেই" />
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {q.data.map((s) => (
            <li key={s.id} className="card-brand card-hover p-5">
              <p className="font-heading text-lg font-bold">{s.name}</p>
              <p className="text-sm text-ink-2">
                <span className="num">{toBnDigits(s.chapterCount)}</span>টি অধ্যায়
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
