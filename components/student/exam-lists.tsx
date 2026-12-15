"use client"

import * as React from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { BookOpenCheck, ChevronRight, Radio } from "lucide-react"
import { CardGridSkeleton, EmptyState, ErrorState, SegTabs, TableSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { LiveExamCard } from "@/components/exam/live-exam-card"
import { attemptAccuracy } from "@/components/exam/shared"
import { PageHeader, StudentPage } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, formatBnDate, formatBnDuration, toBnDigits } from "@/lib/bn"
import { useAuth } from "@/components/providers"
import type { Level } from "@/types/syllabus"

/* ------------------------------------------------------------------ */
/* Page 15: Live exams                                                  */
/* ------------------------------------------------------------------ */
const LIVE_TABS = [
  { value: "running", label: "চলমান" },
  { value: "upcoming", label: "আসন্ন" },
  { value: "ended", label: "শেষ" },
] as const
type LiveTab = (typeof LIVE_TABS)[number]["value"]

const EMPTY: Record<LiveTab, string> = {
  running: "এই মুহূর্তে কোনো লাইভ পরীক্ষা চলছে না",
  upcoming: "সামনে কোনো লাইভ পরীক্ষা নির্ধারিত নেই",
  ended: "এখনো কোনো লাইভ পরীক্ষা শেষ হয়নি",
}

export function LiveExamsView() {
  const { user } = useAuth()
  const [tab, setTab] = React.useState<LiveTab>("running")
  const q = useQuery({ queryKey: qk.exams.list({ type: "live" }), queryFn: () => api.exams.list({ type: "live" }) })

  const level: Level | undefined = user?.level
  const exams = (q.data ?? [])
    .filter((e) => !level || e.level === level)
    .filter((e) =>
      tab === "running" ? e.status === "live" : tab === "upcoming" ? e.status === "upcoming" || e.status === "registration" : e.status === "ended"
    )
    .sort((a, b) => (tab === "ended" ? (b.start ?? "").localeCompare(a.start ?? "") : (a.start ?? "").localeCompare(b.start ?? "")))

  return (
    <StudentPage>
      <PageHeader
        title="লাইভ পরীক্ষা"
        lead="নির্ধারিত সময়ে পুরো ব্যাচ একসাথে। প্রতিটি লাইভ পরীক্ষা একবারই দেওয়া যায়।"
        actions={<SegTabs aria-label="লাইভ পরীক্ষার ধরন" items={LIVE_TABS} value={tab} onValueChange={setTab} panelIdPrefix="live" />}
      />
      <div id={`live-${tab}`} role="tabpanel" aria-labelledby={`live-tab-${tab}`}>
        {q.isPending ? (
          <CardGridSkeleton count={3} />
        ) : q.isError ? (
          <div className="card-brand">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : exams.length === 0 ? (
          <div className="card-brand">
            <EmptyState title={EMPTY[tab]} description={tab === "running" ? "আসন্ন পরীক্ষাগুলো আগেই রেজিস্টার করে রাখো।" : undefined} />
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {exams.map((e) => (
              <LiveExamCard key={e.id} exam={e} context="student" />
            ))}
          </ul>
        )}
      </div>
    </StudentPage>
  )
}

/* ------------------------------------------------------------------ */
/* Page 14: Exam history                                                */
/* ------------------------------------------------------------------ */
const TYPE_TABS = [
  { value: "all", label: "সব" },
  { value: "practice", label: "প্র্যাকটিস" },
  { value: "live", label: "লাইভ" },
] as const

export function HistoryView() {
  const [type, setType] = React.useState<"all" | "practice" | "live">("all")
  const [subject, setSubject] = React.useState("all")
  const attempts = useQuery({ queryKey: qk.attempts.list, queryFn: api.attempts.list })
  const { user } = useAuth()
  const level: Level = user?.level ?? "ssc"
  const subjects = useQuery({ queryKey: qk.syllabus.subjects(level), queryFn: () => api.syllabus.subjects(level) })
  const subjectName = (id: string) => subjects.data?.find((s) => s.id === id)?.name ?? ""

  const usedSubjects = [...new Set((attempts.data ?? []).map((a) => a.exam.subjectId))].filter(Boolean)
  const rows = (attempts.data ?? []).filter(
    (a) => (type === "all" || a.exam.type === type) && (subject === "all" || a.exam.subjectId === subject)
  )

  return (
    <StudentPage>
      <PageHeader title="পরীক্ষার ইতিহাস" lead="সব পরীক্ষা আর তার ফলাফল এক জায়গায়।" />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SegTabs aria-label="পরীক্ষার ধরন" size="sm" items={TYPE_TABS} value={type} onValueChange={setType} />
        <label htmlFor="history-subject" className="sr-only">
          বিষয় দিয়ে ছাঁকো
        </label>
        <Select value={subject} onValueChange={setSubject}>
          <SelectTrigger id="history-subject" className="w-56 max-w-full" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব বিষয়</SelectItem>
            {usedSubjects.map((id) => (
              <SelectItem key={id} value={id}>
                {subjectName(id) || id}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {attempts.isPending ? (
        <TableSkeleton rows={5} cols={5} />
      ) : attempts.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => attempts.refetch()} />
        </div>
      ) : rows.length === 0 ? (
        <div className="card-brand">
          <EmptyState
            title={attempts.data.length ? "এই ছাঁকনিতে কোনো পরীক্ষা নেই" : "এখনো কোনো পরীক্ষা দাওনি"}
            action={
              attempts.data.length ? undefined : (
                <Button asChild>
                  <Link href="/subjects">প্রথম টেস্ট দাও</Link>
                </Button>
              )
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop: table */}
          <div className="card-brand hidden overflow-hidden md:block">
            <Table>
              <caption className="sr-only">পরীক্ষার ইতিহাস</caption>
              <TableHeader>
                <TableRow>
                  <TableHead>পরীক্ষা</TableHead>
                  <TableHead>ধরন</TableHead>
                  <TableHead>তারিখ</TableHead>
                  <TableHead className="text-right">স্কোর</TableHead>
                  <TableHead className="text-right">নির্ভুলতা</TableHead>
                  <TableHead className="text-right">সময়</TableHead>
                  <TableHead>
                    <span className="sr-only">ফলাফল</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="max-w-72 whitespace-normal">
                      <span className="block font-heading font-semibold">{a.exam.title}</span>
                      <span className="text-xs text-ink-2">{subjectName(a.exam.subjectId)}</span>
                    </TableCell>
                    <TableCell>
                      {a.exam.type === "live" ? (
                        <span className="inline-flex items-center gap-1 text-sm text-orange-text">
                          <Radio aria-hidden="true" className="size-3.5" /> লাইভ
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-sm text-ink-2">
                          <BookOpenCheck aria-hidden="true" className="size-3.5" /> প্র্যাকটিস
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{formatBnDate(a.submittedAt)}</TableCell>
                    <TableCell className="num text-right font-bold">
                      {toBnDigits(a.score)}/{toBnDigits(a.totalMarks)}
                    </TableCell>
                    <TableCell className="num text-right">{bnPercent(attemptAccuracy(a))}</TableCell>
                    <TableCell className="text-right text-sm">{formatBnDuration(a.timeTakenSec)}</TableCell>
                    <TableCell>
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/results/${a.id}`} aria-label={`${a.exam.title}: ফলাফল`}>
                          ফলাফল <ChevronRight aria-hidden="true" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {rows.map((a) => (
              <li key={a.id}>
                <Link href={`/results/${a.id}`} className="card-brand block space-y-2 p-4">
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-heading font-semibold">{a.exam.title}</span>
                    <span className="num shrink-0 font-bold">
                      {toBnDigits(a.score)}/{toBnDigits(a.totalMarks)}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-x-3 text-xs text-ink-2">
                    <span>{a.exam.type === "live" ? "লাইভ" : "প্র্যাকটিস"}</span>
                    <span>{formatBnDate(a.submittedAt, { year: false })}</span>
                    <span>নির্ভুলতা {bnPercent(attemptAccuracy(a))}</span>
                    <span>{formatBnDuration(a.timeTakenSec)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </StudentPage>
  )
}
