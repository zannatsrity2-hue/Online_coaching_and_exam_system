"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Check, ChevronLeft, ChevronRight, Eye, FilePlus2, Pencil, RotateCcw, Search, Trash2, Upload } from "lucide-react"
import { EmptyState, ErrorState, TableSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MathText } from "@/components/exam/math-text"
import { PageHeader } from "@/components/layout/page-header"
import { DIFFICULTY_LABEL, SOURCE_LABEL, sourceText } from "./question-meta"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { Difficulty, Question, QuestionSource } from "@/types/question"
import type { Level } from "@/types/syllabus"
import type { QuestionFilters } from "@/types/teacher"

const PAGE = 15
const LABELS = { a: "ক", b: "খ", c: "গ", d: "ঘ" } as const
const DIFF_CLS: Record<Difficulty, string> = {
  easy: "bg-success-tint text-success",
  medium: "bg-warn-tint text-warn",
  hard: "bg-danger-tint text-danger",
}

export function useSyllabusTree() {
  return useQuery({ queryKey: qk.syllabus.tree, queryFn: api.syllabus.tree, staleTime: 5 * 60_000 })
}

export function DifficultyBadge({ d }: { d: Difficulty }) {
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 font-heading text-xs font-semibold", DIFF_CLS[d])}>{DIFFICULTY_LABEL[d]}</span>
}

/** Full question with the correct answer marked (icon + colour + label). Used in the preview drawer and exam editor. */
export function QuestionPreview({ q }: { q: Question }) {
  return (
    <div className="space-y-4">
      <MathText as="div" text={q.text} className="text-[16px] leading-relaxed font-medium" />
      {q.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={q.imageUrl} alt="প্রশ্নের ছবি" className="max-h-56 rounded-btn object-contain" />
      )}
      <ul className="grid gap-2">
        {q.options.map((o) => {
          const correct = o.id === q.correct
          return (
            <li
              key={o.id}
              className={cn(
                "flex items-start gap-3 rounded-[10px] px-3 py-2",
                correct ? "bg-success-tint shadow-[inset_0_0_0_1.5px_var(--color-success)]" : "bg-surface shadow-[inset_0_0_0_1px_var(--color-al-2)]"
              )}
            >
              <span aria-hidden="true" className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold", correct ? "bg-success text-white" : "bg-al-0 text-ink-2")}>
                {correct ? <Check className="size-3.5" /> : LABELS[o.id]}
              </span>
              <span className="min-w-0 flex-1 text-[15px]">
                <MathText text={o.text} />
                {correct && <span className="block text-xs font-semibold text-success">সঠিক উত্তর</span>}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="rounded-[10px] bg-al-0 p-3 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
        <p className="mb-1 font-heading text-sm font-semibold">ব্যাখ্যা</p>
        <MathText as="div" text={q.explanation} className="text-sm text-ink-2" />
      </div>
    </div>
  )
}

function FilterSelect({ id, label, value, onChange, options, disabled }: { id: string; label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; disabled?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} size="sm" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{`সব ${label}`}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** Page 26: question bank. */
export function QuestionBankView() {
  const qc = useQueryClient()
  const tree = useSyllabusTree()
  // ?q= comes from the top-bar search; a new one replaces what is typed here.
  const urlQ = useSearchParams().get("q") ?? ""
  const [search, setSearch] = React.useState(urlQ)
  const [seenQ, setSeenQ] = React.useState(urlQ)
  const deferredSearch = React.useDeferredValue(search)
  const [level, setLevel] = React.useState("all")
  const [subject, setSubject] = React.useState("all")
  const [chapter, setChapter] = React.useState("all")
  const [topic, setTopic] = React.useState("all")
  const [source, setSource] = React.useState("all")
  const [difficulty, setDifficulty] = React.useState("all")
  const [page, setPage] = React.useState(0)
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [preview, setPreview] = React.useState<Question | null>(null)
  const [confirm, setConfirm] = React.useState<string[] | null>(null)
  if (urlQ !== seenQ) {
    setSeenQ(urlQ)
    setSearch(urlQ)
    setPage(0)
  }

  const filters: QuestionFilters = {
    search: deferredSearch || undefined,
    level: level === "all" ? undefined : (level as Level),
    subjectId: subject === "all" ? undefined : subject,
    chapterId: chapter === "all" ? undefined : chapter,
    topicId: topic === "all" ? undefined : topic,
    source: source === "all" ? undefined : (source as QuestionSource["type"]),
    difficulty: difficulty === "all" ? undefined : (difficulty as Difficulty),
  }
  const q = useQuery({ queryKey: qk.questions.list(filters), queryFn: () => api.questions.list(filters) })

  const remove = useMutation({
    mutationFn: (ids: string[]) => api.questions.remove(ids),
    onSuccess: (r) => {
      toast.success(`${toBnDigits(r.removed)}টি প্রশ্ন মুছে ফেলা হয়েছে`)
      setSelected(new Set())
      setConfirm(null)
      void qc.invalidateQueries({ queryKey: qk.questions.all })
    },
    onError: () => toast.error("মুছে ফেলা যায়নি"),
  })

  const t = tree.data
  const name = {
    subject: (id: string) => t?.subjects.find((s) => s.id === id)?.name ?? "",
    chapter: (id: string) => t?.chapters.find((c) => c.id === id)?.name ?? "",
    topic: (id: string) => t?.topics.find((x) => x.id === id)?.name ?? "",
  }
  const subjectOpts = (t?.subjects ?? []).filter((s) => level === "all" || s.level === level).map((s) => ({ value: s.id, label: `${s.name} (${s.level.toUpperCase()})` }))
  const chapterOpts = (t?.chapters ?? []).filter((c) => c.subjectId === subject).map((c) => ({ value: c.id, label: `${toBnDigits(c.number)}. ${c.name}` }))
  const topicOpts = (t?.topics ?? []).filter((x) => x.chapterId === chapter).map((x) => ({ value: x.id, label: x.name }))

  const all = q.data ?? []
  const pages = Math.max(1, Math.ceil(all.length / PAGE))
  const current = Math.min(page, pages - 1)
  const rows = all.slice(current * PAGE, current * PAGE + PAGE)
  const pageIds = rows.map((r) => r.id)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id))
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
      const n = new Set(s)
      if (on) n.add(id)
      else n.delete(id)
      return n
    })
  const resetFilters = () => {
    setSearch("")
    setLevel("all")
    setSubject("all")
    setChapter("all")
    setTopic("all")
    setSource("all")
    setDifficulty("all")
    setPage(0)
  }
  const anyFilter = search || [level, subject, chapter, topic, source, difficulty].some((v) => v !== "all")

  return (
    <>
      <PageHeader
        title="প্রশ্নব্যাংক"
        lead={q.data ? `${toBnDigits(all.length)}টি প্রশ্ন` : undefined}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/teacher/questions/import">
                <Upload aria-hidden="true" /> ইমপোর্ট
              </Link>
            </Button>
            <Button asChild variant="dark">
              <Link href="/teacher/questions/new">
                <FilePlus2 aria-hidden="true" /> নতুন প্রশ্ন
              </Link>
            </Button>
          </>
        }
      />

      <div className="card-brand mb-4 space-y-3 p-4">
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2" />
          <label htmlFor="qb-search" className="sr-only">
            প্রশ্ন খুঁজুন
          </label>
          <Input
            id="qb-search"
            type="search"
            placeholder="প্রশ্ন বা বিকল্পের লেখা দিয়ে খুঁজুন…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
            className="pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          <FilterSelect id="qb-level" label="স্তর" value={level} onChange={(v) => { setLevel(v); setSubject("all"); setChapter("all"); setTopic("all"); setPage(0) }} options={[{ value: "ssc", label: "SSC" }, { value: "hsc", label: "HSC" }]} />
          <FilterSelect id="qb-subject" label="বিষয়" value={subject} onChange={(v) => { setSubject(v); setChapter("all"); setTopic("all"); setPage(0) }} options={subjectOpts} />
          <FilterSelect id="qb-chapter" label="অধ্যায়" value={chapter} disabled={subject === "all"} onChange={(v) => { setChapter(v); setTopic("all"); setPage(0) }} options={chapterOpts} />
          <FilterSelect id="qb-topic" label="টপিক" value={topic} disabled={chapter === "all"} onChange={(v) => { setTopic(v); setPage(0) }} options={topicOpts} />
          <FilterSelect id="qb-source" label="উৎস" value={source} onChange={(v) => { setSource(v); setPage(0) }} options={(["board", "school", "college"] as const).map((s) => ({ value: s, label: SOURCE_LABEL[s] }))} />
          <FilterSelect id="qb-diff" label="কঠিনতা" value={difficulty} onChange={(v) => { setDifficulty(v); setPage(0) }} options={(["easy", "medium", "hard"] as const).map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))} />
        </div>
        {anyFilter && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw aria-hidden="true" /> ফিল্টার মুছে দাও
          </Button>
        )}
      </div>

      {selected.size > 0 && (
        <div role="status" className="sticky top-20 z-20 mb-3 flex flex-wrap items-center gap-3 rounded-card bg-ink px-4 py-2.5 text-white shadow-card">
          <span className="font-heading font-semibold">
            <span className="num">{toBnDigits(selected.size)}</span>টি নির্বাচিত
          </span>
          <Button size="sm" variant="destructive" onClick={() => setConfirm([...selected])}>
            <Trash2 aria-hidden="true" /> মুছে ফেলো
          </Button>
          <Button size="sm" variant="ghost" className="text-white hover:bg-white/10" onClick={() => setSelected(new Set())}>
            বাতিল
          </Button>
        </div>
      )}

      {q.isPending ? (
        <TableSkeleton rows={6} cols={5} />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => q.refetch()} />
        </div>
      ) : all.length === 0 ? (
        <div className="card-brand">
          <EmptyState
            title={anyFilter ? "এই ফিল্টারে কোনো প্রশ্ন নেই" : "প্রশ্নব্যাংক খালি"}
            action={
              <Button asChild>
                <Link href="/teacher/questions/new">প্রথম প্রশ্ন যোগ করো</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card-brand hidden overflow-hidden md:block">
            <Table>
              <caption className="sr-only">প্রশ্নের তালিকা</caption>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="এই পাতার সব প্রশ্ন নির্বাচন করো"
                      checked={allOnPage}
                      onCheckedChange={(v) => pageIds.forEach((id) => toggle(id, v === true))}
                    />
                  </TableHead>
                  <TableHead>প্রশ্ন</TableHead>
                  <TableHead>অধ্যায় · টপিক</TableHead>
                  <TableHead>উৎস</TableHead>
                  <TableHead>কঠিনতা</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">কাজ</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((x) => (
                  <TableRow key={x.id} data-state={selected.has(x.id) ? "selected" : undefined}>
                    <TableCell>
                      <Checkbox aria-label="এই প্রশ্ন নির্বাচন করো" checked={selected.has(x.id)} onCheckedChange={(v) => toggle(x.id, v === true)} />
                    </TableCell>
                    <TableCell className="max-w-md whitespace-normal">
                      <span className="line-clamp-2">
                        <MathText text={x.text} />
                      </span>
                    </TableCell>
                    <TableCell className="max-w-56 text-sm whitespace-normal">
                      <span className="block truncate">{name.chapter(x.chapterId)}</span>
                      <span className="block truncate text-xs text-ink-2">{name.topic(x.topicId)}</span>
                    </TableCell>
                    <TableCell className="text-sm">{sourceText(x.source)}</TableCell>
                    <TableCell>
                      <DifficultyBadge d={x.difficulty} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-0.5">
                        <Button variant="ghost" size="icon-sm" aria-label="প্রিভিউ" onClick={() => setPreview(x)}>
                          <Eye aria-hidden="true" />
                        </Button>
                        <Button asChild variant="ghost" size="icon-sm">
                          <Link href={`/teacher/questions/${x.id}/edit`} aria-label="এডিট">
                            <Pencil aria-hidden="true" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label="মুছে ফেলো" onClick={() => setConfirm([x.id])}>
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {rows.map((x) => (
              <li key={x.id} className="card-brand space-y-3 p-4">
                <div className="flex items-start gap-3">
                  <Checkbox aria-label="এই প্রশ্ন নির্বাচন করো" checked={selected.has(x.id)} onCheckedChange={(v) => toggle(x.id, v === true)} className="mt-1" />
                  <MathText as="div" text={x.text} className="line-clamp-3 min-w-0 flex-1 text-[15px]" />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
                  <span>{name.chapter(x.chapterId)}</span>
                  <DifficultyBadge d={x.difficulty} />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPreview(x)}>
                    <Eye aria-hidden="true" /> প্রিভিউ
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <Link href={`/teacher/questions/${x.id}/edit`}>
                      <Pencil aria-hidden="true" /> এডিট
                    </Link>
                  </Button>
                  <Button size="icon-sm" variant="ghost" aria-label="মুছে ফেলো" onClick={() => setConfirm([x.id])}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {pages > 1 && (
            <nav aria-label="পাতা" className="mt-4 flex items-center justify-center gap-3">
              <Button variant="outline" size="icon-sm" aria-label="আগের পাতা" disabled={current === 0} onClick={() => setPage(current - 1)}>
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span className="num text-sm">
                {toBnDigits(current + 1)} / {toBnDigits(pages)}
              </span>
              <Button variant="outline" size="icon-sm" aria-label="পরের পাতা" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
                <ChevronRight aria-hidden="true" />
              </Button>
            </nav>
          )}
        </>
      )}

      <Sheet open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {preview && (
            <>
              <SheetHeader>
                <SheetTitle>প্রশ্নের প্রিভিউ</SheetTitle>
                <SheetDescription>
                  {name.subject(preview.subjectId)} · {name.chapter(preview.chapterId)} · {name.topic(preview.topicId)}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6">
                <div className="flex flex-wrap gap-2 text-xs">
                  <DifficultyBadge d={preview.difficulty} />
                  <span className="rounded-full bg-al-0 px-2 py-0.5 shadow-[inset_0_0_0_1px_var(--color-al-2)]">{sourceText(preview.source)}</span>
                </div>
                <QuestionPreview q={preview} />
                <Button asChild variant="dark">
                  <Link href={`/teacher/questions/${preview.id}/edit`}>
                    <Pencil aria-hidden="true" /> এডিট করো
                  </Link>
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>প্রশ্ন মুছে ফেলবে?</DialogTitle>
            <DialogDescription>
              {toBnDigits(confirm?.length ?? 0)}টি প্রশ্ন প্রশ্নব্যাংক থেকে মুছে যাবে। আগের পরীক্ষার ফলাফলে এগুলো আর দেখা যাবে না। এটা ফেরানো যাবে না।
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">বাতিল</Button>
            </DialogClose>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => confirm && remove.mutate(confirm)}>
              {remove.isPending ? "মুছে ফেলা হচ্ছে…" : "মুছে ফেলো"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
