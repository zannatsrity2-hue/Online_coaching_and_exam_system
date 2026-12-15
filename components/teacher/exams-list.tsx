"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { BarChart3, ClipboardPlus, Pencil, Trash2 } from "lucide-react"
import { EmptyState, ErrorState, SegTabs, StatusBadge, TableSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { PageHeader } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDateTime, formatBnDuration, toBnDigits } from "@/lib/bn"
import type { TeacherExam } from "@/types/teacher"

export type TeacherState = "draft" | "scheduled" | "live" | "ended"

/** Where an exam sits in the teacher's workflow. Practice exams are "live" once published. */
export function teacherState(e: TeacherExam): TeacherState {
  if (e.state === "draft") return "draft"
  if (e.type === "practice") return "live"
  return e.status === "live" ? "live" : e.status === "ended" ? "ended" : "scheduled"
}

const TABS: { value: TeacherState; label: string }[] = [
  { value: "draft", label: "খসড়া" },
  { value: "scheduled", label: "নির্ধারিত" },
  { value: "live", label: "লাইভ" },
  { value: "ended", label: "শেষ" },
]

function StateBadge({ e }: { e: TeacherExam }) {
  const s = teacherState(e)
  if (s === "draft") return <span className="inline-flex h-7 items-center rounded-full bg-al-2 px-2.5 font-heading text-[13px] font-semibold text-ink-2">খসড়া</span>
  if (e.type === "practice") return <span className="inline-flex h-7 items-center rounded-full bg-success-tint px-2.5 font-heading text-[13px] font-semibold text-success">প্র্যাকটিস · চালু</span>
  return <StatusBadge status={e.status} />
}

/** Page 29: exams list. */
export function TeacherExamsView() {
  const qc = useQueryClient()
  const [tab, setTab] = React.useState<TeacherState>("scheduled")
  const [confirm, setConfirm] = React.useState<TeacherExam | null>(null)
  const q = useQuery({ queryKey: qk.teacher.exams, queryFn: api.teacher.exams })
  const remove = useMutation({
    mutationFn: (id: string) => api.teacher.deleteExam(id),
    onSuccess: () => {
      toast.success("পরীক্ষা মুছে ফেলা হয়েছে")
      setConfirm(null)
      void qc.invalidateQueries({ queryKey: qk.teacher.all })
      void qc.invalidateQueries({ queryKey: qk.exams.all })
    },
    onError: () => toast.error("মুছে ফেলা যায়নি"),
  })

  const all = q.data ?? []
  const counts = Object.fromEntries(TABS.map((t) => [t.value, all.filter((e) => teacherState(e) === t.value).length])) as Record<TeacherState, number>
  const rows = all
    .filter((e) => teacherState(e) === tab)
    .sort((a, b) => (tab === "ended" ? (b.start ?? "").localeCompare(a.start ?? "") : (a.start ?? "").localeCompare(b.start ?? "")))

  const actions = (e: TeacherExam) => (
    <div className="flex justify-end gap-0.5">
      {teacherState(e) !== "draft" && (
        <Button asChild variant="ghost" size="icon-sm">
          <Link href={`/teacher/exams/${e.id}/report`} aria-label={`${e.title}: রিপোর্ট`}>
            <BarChart3 aria-hidden="true" />
          </Link>
        </Button>
      )}
      <Button asChild variant="ghost" size="icon-sm">
        <Link href={`/teacher/exams/${e.id}/edit`} aria-label={`${e.title}: এডিট`}>
          <Pencil aria-hidden="true" />
        </Link>
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={`${e.title}: মুছে ফেলো`} onClick={() => setConfirm(e)}>
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  )

  return (
    <>
      <PageHeader
        title="পরীক্ষা"
        actions={
          <Button asChild variant="dark">
            <Link href="/teacher/exams/new">
              <ClipboardPlus aria-hidden="true" /> নতুন পরীক্ষা
            </Link>
          </Button>
        }
      />
      <SegTabs
        aria-label="পরীক্ষার অবস্থা"
        className="mb-5"
        items={TABS.map((t) => ({ value: t.value, label: `${t.label} (${toBnDigits(counts[t.value] ?? 0)})` }))}
        value={tab}
        onValueChange={setTab}
        panelIdPrefix="tex"
      />
      <div id={`tex-${tab}`} role="tabpanel" aria-labelledby={`tex-tab-${tab}`}>
        {q.isPending ? (
          <TableSkeleton rows={4} cols={5} />
        ) : q.isError ? (
          <div className="card-brand">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : rows.length === 0 ? (
          <div className="card-brand">
            <EmptyState title="এই তালিকায় কোনো পরীক্ষা নেই" action={tab === "draft" || tab === "scheduled" ? <Button asChild><Link href="/teacher/exams/new">পরীক্ষা তৈরি করো</Link></Button> : undefined} />
          </div>
        ) : (
          <>
            <div className="card-brand hidden overflow-hidden md:block">
              <Table>
                <caption className="sr-only">পরীক্ষার তালিকা</caption>
                <TableHeader>
                  <TableRow>
                    <TableHead>পরীক্ষা</TableHead>
                    <TableHead>ব্যাচ</TableHead>
                    <TableHead>সময়</TableHead>
                    <TableHead className="text-right">প্রশ্ন</TableHead>
                    <TableHead className="text-right">অংশগ্রহণ</TableHead>
                    <TableHead>অবস্থা</TableHead>
                    <TableHead>
                      <span className="sr-only">কাজ</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="max-w-72 whitespace-normal">
                        <span className="block font-heading font-semibold">{e.title}</span>
                        <span className="text-xs text-ink-2">
                          {e.type === "live" ? "লাইভ" : "প্র্যাকটিস"} · {formatBnDuration(e.durationSec)}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{e.batchName ?? "—"}</TableCell>
                      <TableCell className="text-sm">{e.start ? formatBnDateTime(e.start) : "—"}</TableCell>
                      <TableCell className="num text-right">{toBnDigits(e.questionCount)}</TableCell>
                      <TableCell className="num text-right">{toBnDigits(e.participants)}</TableCell>
                      <TableCell>
                        <StateBadge e={e} />
                      </TableCell>
                      <TableCell>{actions(e)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="space-y-3 md:hidden">
              {rows.map((e) => (
                <li key={e.id} className="card-brand space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-heading font-semibold">{e.title}</p>
                    <StateBadge e={e} />
                  </div>
                  <p className="text-xs text-ink-2">
                    {e.batchName ?? "—"} · {e.start ? formatBnDateTime(e.start) : "সময় ঠিক হয়নি"} · {toBnDigits(e.questionCount)}টি প্রশ্ন · {toBnDigits(e.participants)} জন
                  </p>
                  {actions(e)}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>পরীক্ষা মুছে ফেলবে?</DialogTitle>
            <DialogDescription>
              “{confirm?.title}” মুছে যাবে।{confirm && confirm.participants > 0 ? ` ${toBnDigits(confirm.participants)} জনের ফলাফলও আর দেখা যাবে না।` : ""} এটা ফেরানো যাবে না।
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">বাতিল</Button>
            </DialogClose>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => confirm && remove.mutate(confirm.id)}>
              {remove.isPending ? "মুছে ফেলা হচ্ছে…" : "মুছে ফেলো"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
