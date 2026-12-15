"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { AlertTriangle, Check, Download, FileSpreadsheet, Upload, X } from "lucide-react"
import { ErrorState, PageSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { MathText } from "@/components/exam/math-text"
import { PageHeader } from "@/components/layout/page-header"
import { BOARDS } from "./question-meta"
import { useSyllabusTree } from "./question-bank"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import { downloadCsv, readTable } from "@/lib/import-table"
import { cn } from "@/lib/utils"
import type { Chapter, Subject, Topic } from "@/types/syllabus"
import type { Difficulty, OptionId, QuestionSource } from "@/types/question"
import type { ImportRow, QuestionInput } from "@/types/teacher"

/** Column keys of the template, in order. English keys so Excel and code agree; Bangla values are fine. */
const COLUMNS = [
  "level",
  "subject",
  "chapter_no",
  "topic",
  "question",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "correct",
  "explanation",
  "source",
  "source_name",
  "year",
  "difficulty",
] as const

const MAX_ROWS = 500
const BN = "০১২৩৪৫৬৭৮৯"
const toEn = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN.indexOf(d)))

const CORRECT: Record<string, OptionId> = { a: "a", b: "b", c: "c", d: "d", ক: "a", খ: "b", গ: "c", ঘ: "d" }
const SOURCES: Record<string, QuestionSource["type"]> = { board: "board", school: "school", college: "college", বোর্ড: "board", স্কুল: "school", কলেজ: "college" }
const DIFFS: Record<string, Difficulty> = { easy: "easy", medium: "medium", hard: "hard", সহজ: "easy", মাঝারি: "medium", কঠিন: "hard" }

function downloadTemplate() {
  downloadCsv("question-import-template.csv", [
    [...COLUMNS],
    ["ssc", "পদার্থবিজ্ঞান", 1, "ভৌত রাশি", "নমুনা প্রশ্ন: নিচের কোনটি মৌলিক রাশি?", "বল", "ভর", "বেগ", "ত্বরণ", "খ", "নমুনা ব্যাখ্যা", "বোর্ড", "ঢাকা বোর্ড", 2024, "সহজ"],
    ["ssc", "পদার্থবিজ্ঞান", 2, "ত্বরণ", "নমুনা প্রশ্ন: $v = u + at$ সমীকরণে a কী?", "বেগ", "সময়", "ত্বরণ", "সরণ", "গ", "নমুনা ব্যাখ্যা", "স্কুল", "নমুনা স্কুল", "", "মাঝারি"],
  ])
}

type Tree = { subjects: Subject[]; chapters: Chapter[]; topics: Topic[] }

/** Turn raw table rows into checked question inputs, with Bangla error messages per row. */
function validate(table: string[][], tree: Tree): { rows: ImportRow[]; headerError?: string } {
  const [header, ...body] = table
  if (!header) return { rows: [], headerError: "ফাইলে কোনো সারি নেই।" }
  const keys = header.map((h) => h.trim().toLowerCase())
  const missing = COLUMNS.filter((c) => !["source_name", "year", "difficulty", "topic"].includes(c) && !keys.includes(c))
  if (missing.length) return { rows: [], headerError: `এই কলামগুলো পাওয়া যায়নি: ${missing.join(", ")}। টেমপ্লেট ডাউনলোড করে মিলিয়ে নাও।` }
  if (body.length > MAX_ROWS) return { rows: [], headerError: `একবারে সর্বোচ্চ ${toBnDigits(MAX_ROWS)}টি প্রশ্ন ইমপোর্ট করা যায়।` }

  const rows = body.map((cells, i): ImportRow => {
    const raw = Object.fromEntries(keys.map((k, j) => [k, (cells[j] ?? "").trim()]))
    const errors: string[] = []
    const level = raw.level?.toLowerCase()
    if (level !== "ssc" && level !== "hsc") errors.push("level হবে ssc বা hsc")
    const subject = tree.subjects.find((s) => (s.name === raw.subject || s.id === raw.subject) && s.level === level)
    if (!subject) errors.push(`বিষয় “${raw.subject || "খালি"}” এই স্তরে নেই`)
    const chNo = Number(toEn(raw.chapter_no ?? ""))
    const chapter = subject ? tree.chapters.find((c) => c.subjectId === subject.id && c.number === chNo) : undefined
    if (subject && !chapter) errors.push(`অধ্যায় নম্বর “${raw.chapter_no || "খালি"}” পাওয়া যায়নি`)
    const chapterTopics = chapter ? tree.topics.filter((t) => t.chapterId === chapter.id) : []
    const topic = raw.topic ? chapterTopics.find((t) => t.name === raw.topic) : undefined
    if (chapter && !topic) errors.push(raw.topic ? `টপিক “${raw.topic}” এই অধ্যায়ে নেই` : "টপিক লেখা হয়নি")
    if ((raw.question ?? "").length < 5) errors.push("প্রশ্ন খালি বা খুব ছোট")
    const opts = (["option_a", "option_b", "option_c", "option_d"] as const).map((k) => raw[k] ?? "")
    if (opts.some((o) => !o)) errors.push("চারটি বিকল্পই লাগবে")
    const correct = CORRECT[(raw.correct ?? "").toLowerCase()]
    if (!correct) errors.push("correct হবে ক/খ/গ/ঘ বা a/b/c/d")
    if ((raw.explanation ?? "").length < 2) errors.push("ব্যাখ্যা খালি")
    const sourceType = SOURCES[(raw.source ?? "").toLowerCase()] ?? (raw.source ? undefined : "school")
    let source: QuestionSource | undefined
    if (!sourceType) errors.push("source হবে বোর্ড/স্কুল/কলেজ")
    else if (sourceType === "board") {
      const year = Number(toEn(raw.year ?? ""))
      const board = BOARDS.find((b) => b === raw.source_name || b.replace(" বোর্ড", "") === raw.source_name)
      if (!board) errors.push(`বোর্ডের নাম “${raw.source_name || "খালি"}” চেনা যায়নি`)
      if (!(year >= 2000 && year <= 2026)) errors.push("বোর্ড প্রশ্নের সাল ২০০০–২০২৬ হতে হবে")
      if (board && year) source = { type: "board", board, year }
    } else {
      source = { type: sourceType, name: raw.source_name || (sourceType === "school" ? "নাম দেওয়া হয়নি" : "নাম দেওয়া হয়নি") }
    }
    const difficulty = raw.difficulty ? DIFFS[raw.difficulty.toLowerCase()] : "medium"
    if (!difficulty) errors.push("difficulty হবে সহজ/মাঝারি/কঠিন")

    const input: QuestionInput | undefined =
      errors.length === 0 && subject && chapter && topic && correct && source && difficulty
        ? {
            level: level as QuestionInput["level"],
            subjectId: subject.id,
            chapterId: chapter.id,
            topicId: topic.id,
            text: raw.question,
            options: (["a", "b", "c", "d"] as const).map((id, k) => ({ id, text: opts[k] })),
            correct,
            explanation: raw.explanation,
            source,
            difficulty,
          }
        : undefined
    // Row numbers match the spreadsheet: header is row 1.
    return { row: i + 2, input, errors, raw }
  })
  return { rows }
}

/** Page 28: import questions from Excel / CSV. */
export function QuestionImportView() {
  const tree = useSyllabusTree()
  const qc = useQueryClient()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)
  const [fileName, setFileName] = React.useState<string | null>(null)
  const [result, setResult] = React.useState<{ rows: ImportRow[]; headerError?: string } | null>(null)
  const [onlyErrors, setOnlyErrors] = React.useState(false)
  const [reading, setReading] = React.useState(false)
  const [done, setDone] = React.useState<number | null>(null)

  const importMut = useMutation({
    mutationFn: (inputs: QuestionInput[]) => api.questions.importMany(inputs),
    onSuccess: (r) => {
      setDone(r.imported)
      setResult(null)
      setFileName(null)
      void qc.invalidateQueries({ queryKey: qk.questions.all })
      void qc.invalidateQueries({ queryKey: qk.teacher.dashboard })
      toast.success(`${toBnDigits(r.imported)}টি প্রশ্ন ইমপোর্ট হয়েছে`)
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "ইমপোর্ট হয়নি"),
  })

  async function handleFile(file: File | undefined) {
    if (!file || !tree.data) return
    setReading(true)
    setDone(null)
    try {
      const table = await readTable(file)
      setFileName(file.name)
      setResult(validate(table, tree.data))
      setOnlyErrors(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ফাইল পড়া যায়নি")
    } finally {
      setReading(false)
    }
  }

  if (tree.isPending) return <PageSkeleton />
  if (tree.isError) return <ErrorState onRetry={() => tree.refetch()} />

  const rows = result?.rows ?? []
  const valid = rows.filter((r) => r.input)
  const invalid = rows.length - valid.length
  const shown = onlyErrors ? rows.filter((r) => !r.input) : rows

  return (
    <>
      <PageHeader back={{ href: "/teacher/questions", label: "প্রশ্নব্যাংক" }} title="প্রশ্ন ইমপোর্ট" lead="Excel (.xlsx) বা CSV ফাইল থেকে একসাথে অনেক প্রশ্ন যোগ করো।" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            void handleFile(e.dataTransfer.files?.[0])
          }}
          className={cn(
            "flex min-h-56 flex-col items-center justify-center gap-4 rounded-card border-2 border-dashed p-8 text-center transition-colors",
            dragging ? "border-orange bg-orange-tint" : "border-steel bg-surface"
          )}
        >
          <FileSpreadsheet aria-hidden="true" className="size-10 text-ink-2" />
          <div>
            <p className="font-heading text-lg font-bold">{reading ? "ফাইল পড়া হচ্ছে…" : "ফাইল এখানে টেনে আনো"}</p>
            <p className="text-sm text-ink-2">অথবা বেছে নাও · .xlsx বা .csv · সর্বোচ্চ {toBnDigits(MAX_ROWS)}টি প্রশ্ন</p>
          </div>
          <Button variant="dark" disabled={reading} onClick={() => inputRef.current?.click()}>
            <Upload aria-hidden="true" /> ফাইল বেছে নাও
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              void handleFile(e.target.files?.[0])
              e.target.value = ""
            }}
          />
          {fileName && <p className="text-sm text-ink-2">ফাইল: {fileName}</p>}
        </div>

        <aside className="card-brand space-y-3 p-5">
          <h2 className="font-heading font-bold">টেমপ্লেট</h2>
          <p className="text-sm text-ink-2">
            টেমপ্লেট ডাউনলোড করে Excel-এ খোলো, প্রতি সারিতে একটি প্রশ্ন লেখো। বিষয়ের নাম, অধ্যায় নম্বর আর টপিক সিলেবাসের সাথে হুবহু মিলতে হবে।
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">
            <li>correct: ক/খ/গ/ঘ</li>
            <li>source: বোর্ড/স্কুল/কলেজ</li>
            <li>বোর্ড হলে source_name-এ বোর্ড আর year-এ সাল</li>
            <li>difficulty: সহজ/মাঝারি/কঠিন</li>
          </ul>
          <Button variant="outline" onClick={downloadTemplate}>
            <Download aria-hidden="true" /> টেমপ্লেট (CSV)
          </Button>
        </aside>
      </div>

      {done !== null && (
        <div role="status" className="mt-6 flex flex-wrap items-center gap-3 rounded-card bg-success-tint p-4 text-success">
          <Check aria-hidden="true" className="size-5" />
          <p className="font-heading font-semibold">{toBnDigits(done)}টি প্রশ্ন প্রশ্নব্যাংকে যোগ হয়েছে।</p>
          <Button asChild size="sm" variant="dark" className="ml-auto">
            <Link href="/teacher/questions">প্রশ্নব্যাংকে দেখো</Link>
          </Button>
        </div>
      )}

      {result?.headerError && (
        <p role="alert" className="mt-6 flex items-start gap-2 rounded-card bg-danger-tint p-4 text-danger">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          {result.headerError}
        </p>
      )}

      {rows.length > 0 && (
        <section aria-labelledby="imp-preview" className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="imp-preview" className="text-h3">
              প্রিভিউ
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2.5 py-0.5 text-sm font-semibold text-success">
              <Check aria-hidden="true" className="size-4" /> {toBnDigits(valid.length)}টি ঠিক আছে
            </span>
            {invalid > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-danger-tint px-2.5 py-0.5 text-sm font-semibold text-danger">
                <X aria-hidden="true" className="size-4" /> {toBnDigits(invalid)}টিতে ভুল
              </span>
            )}
            {invalid > 0 && (
              <div className="flex items-center gap-2">
                <Switch id="only-err" checked={onlyErrors} onCheckedChange={setOnlyErrors} />
                <Label htmlFor="only-err">শুধু ভুল সারি</Label>
              </div>
            )}
            <Button
              variant="dark"
              className="ml-auto"
              disabled={!valid.length || importMut.isPending}
              onClick={() => importMut.mutate(valid.map((r) => r.input as QuestionInput))}
            >
              {importMut.isPending ? "ইমপোর্ট হচ্ছে…" : `${toBnDigits(valid.length)}টি প্রশ্ন ইমপোর্ট করো`}
            </Button>
          </div>
          {invalid > 0 && <p className="text-sm text-ink-2">ভুল সারিগুলো বাদ যাবে। ফাইলে ঠিক করে আবার আপলোড করতে পারো।</p>}

          <div className="card-brand overflow-hidden">
            <Table>
              <caption className="sr-only">ইমপোর্টের সারি</caption>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">সারি</TableHead>
                  <TableHead>প্রশ্ন</TableHead>
                  <TableHead>বিষয় · অধ্যায় · টপিক</TableHead>
                  <TableHead>সঠিক</TableHead>
                  <TableHead>অবস্থা</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((r) => (
                  <TableRow key={r.row} className={cn(!r.input && "bg-danger-tint/60 hover:bg-danger-tint")}>
                    <TableCell className="num font-semibold">{toBnDigits(r.row)}</TableCell>
                    <TableCell className="max-w-sm whitespace-normal">
                      <span className="line-clamp-2">
                        <MathText text={r.raw.question || "—"} />
                      </span>
                    </TableCell>
                    <TableCell className="text-sm whitespace-normal">
                      {r.raw.subject || "—"} · {r.raw.chapter_no || "—"} · {r.raw.topic || "—"}
                    </TableCell>
                    <TableCell>{r.raw.correct || "—"}</TableCell>
                    <TableCell className="whitespace-normal">
                      {r.input ? (
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-success">
                          <Check aria-hidden="true" className="size-4" /> ঠিক আছে
                        </span>
                      ) : (
                        <ul className="space-y-0.5 text-sm text-danger">
                          {r.errors.map((e) => (
                            <li key={e} className="flex items-start gap-1">
                              <X aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                              {e}
                            </li>
                          ))}
                        </ul>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </>
  )
}
