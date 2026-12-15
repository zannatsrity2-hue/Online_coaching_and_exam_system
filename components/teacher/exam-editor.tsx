"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ArrowLeft, ArrowRight, Pencil, Search, Shuffle, X } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton, PageSkeleton, Ruler, SegTabs } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { MathText } from "@/components/exam/math-text"
import { PageHeader } from "@/components/layout/page-header"
import { DifficultyBadge, useSyllabusTree } from "./question-bank"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDateTime, formatBnDuration, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { Exam } from "@/types/exam"
import type { ExamInput } from "@/types/teacher"

/* Times are entered as Bangladesh local time, whatever the device timezone. */
const toLocalInput = (iso?: string) => {
  if (!iso) return ""
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value])
  )
  return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}`
}
const fromLocalInput = (v: string) => new Date(`${v}:00+06:00`).toISOString()

/** Fisher–Yates shuffle (used only from click handlers). */
function shuffled<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const always = { when: () => true }
const schema = z
  .object({
    title: z.string().trim().min(3, "পরীক্ষার নাম লেখো"),
    type: z.enum(["practice", "live"]),
    level: z.enum(["ssc", "hsc"]),
    subjectId: z.string().min(1, "বিষয় বেছে নাও"),
    chapterIds: z.array(z.string()).min(1, "অন্তত একটি অধ্যায় বেছে নাও"),
    batchId: z.string(),
    questionIds: z.array(z.string()).min(1, "অন্তত একটি প্রশ্ন বেছে নাও"),
    durationMin: z.string().regex(/^\d+$/, "মিনিট সংখ্যায় লেখো").refine((v) => Number(v) >= 1 && Number(v) <= 300, "১–৩০০ মিনিটের মধ্যে"),
    start: z.string(),
    end: z.string(),
    marksPerQuestion: z.string().regex(/^\d+(\.\d+)?$/, "সংখ্যা লেখো").refine((v) => Number(v) > 0 && Number(v) <= 10, "০–১০-এর মধ্যে"),
    negativeMarking: z.enum(["0", "0.25", "0.5"]),
    shuffleQuestions: z.boolean(),
    shuffleOptions: z.boolean(),
    oneAttempt: z.boolean(),
  })
  .refine((v) => v.type !== "live" || !!v.batchId, { path: ["batchId"], message: "লাইভ পরীক্ষার জন্য ব্যাচ বেছে নাও", ...always })
  .refine((v) => v.type !== "live" || !!v.start, { path: ["start"], message: "শুরুর সময় দাও", ...always })
  .refine((v) => v.type !== "live" || !!v.end, { path: ["end"], message: "শেষের সময় দাও", ...always })
  .refine((v) => v.type !== "live" || !v.start || !v.end || v.end > v.start, { path: ["end"], message: "শেষের সময় শুরুর পরে হতে হবে", ...always })
  .refine(
    (v) => v.type !== "live" || !v.start || !v.end || (new Date(fromLocalInput(v.end)).getTime() - new Date(fromLocalInput(v.start)).getTime()) / 60_000 >= Number(v.durationMin),
    { path: ["durationMin"], message: "পরীক্ষার সময় খোলা থাকার সময়ের চেয়ে বেশি", ...always }
  )

type FormIn = z.input<typeof schema>

const STEPS: { title: string; fields: FieldPath<FormIn>[] }[] = [
  { title: "বিবরণ", fields: ["title", "type", "level", "subjectId", "chapterIds", "batchId"] },
  { title: "প্রশ্ন", fields: ["questionIds"] },
  { title: "সেটিংস", fields: ["durationMin", "start", "end", "marksPerQuestion", "negativeMarking"] },
  { title: "যাচাই", fields: [] },
]

function defaults(e?: Exam): FormIn {
  return {
    title: e?.title ?? "",
    type: e?.type ?? "live",
    level: e?.level ?? "ssc",
    subjectId: e?.subjectId ?? "",
    chapterIds: e?.chapterIds ?? [],
    batchId: e?.batchId ?? "",
    questionIds: e?.questionIds ?? [],
    durationMin: String(Math.round((e?.durationSec ?? 1200) / 60)),
    start: toLocalInput(e?.start),
    end: toLocalInput(e?.end),
    marksPerQuestion: String(e?.settings.marksPerQuestion ?? 1),
    negativeMarking: (String(e?.settings.negativeMarking ?? 0.25) as FormIn["negativeMarking"]) ?? "0.25",
    shuffleQuestions: e?.settings.shuffleQuestions ?? true,
    shuffleOptions: e?.settings.shuffleOptions ?? true,
    oneAttempt: e?.settings.oneAttempt ?? true,
  }
}

function toInput(v: FormIn, state: ExamInput["state"]): ExamInput {
  const live = v.type === "live"
  return {
    title: v.title.trim(),
    type: v.type,
    level: v.level,
    subjectId: v.subjectId,
    chapterIds: v.chapterIds,
    batchId: v.batchId || undefined,
    questionIds: v.questionIds,
    durationSec: Number(v.durationMin) * 60,
    start: live && v.start ? fromLocalInput(v.start) : undefined,
    end: live && v.end ? fromLocalInput(v.end) : undefined,
    settings: {
      marksPerQuestion: Number(v.marksPerQuestion),
      negativeMarking: Number(v.negativeMarking),
      shuffleQuestions: v.shuffleQuestions,
      shuffleOptions: v.shuffleOptions,
      oneAttempt: live ? v.oneAttempt : false,
    },
    state,
  }
}

function ExamEditor({ initial }: { initial?: Exam }) {
  const router = useRouter()
  const qc = useQueryClient()
  const tree = useSyllabusTree()
  const batches = useQuery({ queryKey: qk.myBatches, queryFn: api.batches.mine })
  const [step, setStep] = React.useState(0)
  const [mode, setMode] = React.useState<"manual" | "random">("manual")
  const [search, setSearch] = React.useState("")
  const [counts, setCounts] = React.useState<Record<string, string>>({})
  const [saving, setSaving] = React.useState<ExamInput["state"] | null>(null)
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const [moved, setMoved] = React.useState(false)
  const form = useForm<FormIn>({ resolver: zodResolver(schema), defaultValues: defaults(initial) })
  const { errors } = form.formState
  const v = useWatch({ control: form.control }) as FormIn

  // Step checks use trigger(); re-check a field as soon as it changes while it shows an error.
  React.useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ name }) => {
          if (name && form.getFieldState(name as FieldPath<FormIn>).error) void form.trigger(name as FieldPath<FormIn>)
        },
      }),
    [form]
  )
  React.useEffect(() => {
    if (moved) headingRef.current?.focus()
  }, [step, moved])

  const pool = useQuery({
    queryKey: qk.questions.list({ subjectId: v.subjectId }),
    queryFn: () => api.questions.list({ subjectId: v.subjectId }),
    enabled: !!v.subjectId,
  })
  const inChapters = (pool.data ?? []).filter((q) => v.chapterIds.includes(q.chapterId))
  const term = search.trim().toLowerCase()
  const visible = inChapters.filter((q) => !term || q.text.toLowerCase().includes(term))

  const t = tree.data
  const subjects = (t?.subjects ?? []).filter((s) => s.level === v.level)
  const chapters = (t?.chapters ?? []).filter((c) => c.subjectId === v.subjectId)
  const chapterName = (id: string) => t?.chapters.find((c) => c.id === id)?.name ?? ""
  const topicName = (id: string) => t?.topics.find((x) => x.id === id)?.name ?? ""

  const goTo = (n: number) => {
    setMoved(true)
    setStep(n)
  }
  const next = async () => {
    if (await form.trigger(STEPS[step].fields, { shouldFocus: true })) goTo(step + 1)
  }
  const setQuestions = (ids: string[]) => form.setValue("questionIds", ids, { shouldDirty: true })
  const toggleQ = (id: string, on: boolean) => {
    const cur = form.getValues("questionIds").filter((x) => x !== id)
    setQuestions(on ? [...cur, id] : cur)
  }

  function pickRandom() {
    const picked: string[] = []
    for (const ch of v.chapterIds) {
      const want = Math.max(0, Number(counts[ch] || 0))
      picked.push(...shuffled(inChapters.filter((q) => q.chapterId === ch).map((q) => q.id)).slice(0, want))
    }
    if (!picked.length) return toast.error("প্রতিটি অধ্যায় থেকে কয়টি প্রশ্ন চাও, লেখো")
    setQuestions(picked)
    toast.success(`${toBnDigits(picked.length)}টি প্রশ্ন র‍্যান্ডম বাছাই হয়েছে`)
  }

  async function save(state: ExamInput["state"]) {
    const ok = await form.trigger()
    if (!ok) {
      const firstBad = STEPS.findIndex((s) => s.fields.some((f) => form.getFieldState(f).error))
      if (firstBad >= 0) goTo(firstBad)
      return toast.error("কিছু তথ্য ঠিক নেই, দেখে নাও")
    }
    setSaving(state)
    try {
      const input = toInput(form.getValues(), state)
      if (initial) await api.teacher.updateExam(initial.id, input)
      else await api.teacher.createExam(input)
      void qc.invalidateQueries({ queryKey: qk.teacher.all })
      void qc.invalidateQueries({ queryKey: qk.exams.all })
      toast.success(state === "draft" ? "খসড়া সেভ হয়েছে" : "পরীক্ষা প্রকাশ হয়েছে")
      router.push("/teacher/exams")
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "সেভ করা যায়নি")
      setSaving(null)
    }
  }

  if (tree.isError) return <ErrorState onRetry={() => tree.refetch()} />

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Ruler
        size="sm"
        value={step / (STEPS.length - 1)}
        majors={STEPS.map((s) => s.title)}
        minorPerGap={4}
        aria-label="পরীক্ষা তৈরির ধাপ"
        valueText={`ধাপ ${toBnDigits(step + 1)}, মোট ${toBnDigits(STEPS.length)}`}
        className="mx-4"
      />
      <h2 ref={headingRef} tabIndex={-1} className="text-h3 outline-none">
        <span className="num mr-2 text-base text-ink-2">
          {toBnDigits(step + 1)}/{toBnDigits(STEPS.length)}
        </span>
        {STEPS[step].title}
      </h2>

      <form noValidate onSubmit={(e) => e.preventDefault()} className="card-brand p-5 sm:p-6">
        {step === 0 && (
          <FieldGroup>
            <Field data-invalid={!!errors.title}>
              <FieldLabel htmlFor="ex-title">পরীক্ষার নাম</FieldLabel>
              <Input id="ex-title" placeholder="যেমন: সাপ্তাহিক লাইভ পরীক্ষা — গতি" aria-invalid={!!errors.title} {...form.register("title")} />
              <FieldError errors={[errors.title]} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldSet>
                <FieldLegend variant="label">ধরন</FieldLegend>
                <Controller
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <RadioGroup value={field.value} onValueChange={field.onChange} className="flex gap-6">
                      <div className="flex items-center gap-2">
                        <RadioGroupItem id="ex-type-live" value="live" />
                        <FieldLabel htmlFor="ex-type-live">লাইভ</FieldLabel>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem id="ex-type-practice" value="practice" />
                        <FieldLabel htmlFor="ex-type-practice">প্র্যাকটিস</FieldLabel>
                      </div>
                    </RadioGroup>
                  )}
                />
                <FieldDescription>{v.type === "live" ? "নির্ধারিত সময়ে, একবারই দেওয়া যাবে।" : "যেকোনো সময় দেওয়া যাবে।"}</FieldDescription>
              </FieldSet>
              <FieldSet>
                <FieldLegend variant="label">স্তর</FieldLegend>
                <Controller
                  control={form.control}
                  name="level"
                  render={({ field }) => (
                    <RadioGroup
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val)
                        form.setValue("subjectId", "")
                        form.setValue("chapterIds", [])
                        setQuestions([])
                      }}
                      className="flex gap-6"
                    >
                      {(["ssc", "hsc"] as const).map((l) => (
                        <div key={l} className="flex items-center gap-2">
                          <RadioGroupItem id={`ex-level-${l}`} value={l} />
                          <FieldLabel htmlFor={`ex-level-${l}`} className="num">
                            {l.toUpperCase()}
                          </FieldLabel>
                        </div>
                      ))}
                    </RadioGroup>
                  )}
                />
              </FieldSet>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.subjectId}>
                <FieldLabel htmlFor="ex-subject">বিষয়</FieldLabel>
                <Controller
                  control={form.control}
                  name="subjectId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val)
                        form.setValue("chapterIds", [])
                        setQuestions([])
                      }}
                    >
                      <SelectTrigger id="ex-subject" ref={field.ref} className="w-full" aria-invalid={!!errors.subjectId}>
                        <SelectValue placeholder="বেছে নাও" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.subjectId]} />
              </Field>
              <Field data-invalid={!!errors.batchId}>
                <FieldLabel htmlFor="ex-batch">ব্যাচ{v.type === "practice" ? " (ঐচ্ছিক)" : ""}</FieldLabel>
                <Controller
                  control={form.control}
                  name="batchId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="ex-batch" ref={field.ref} className="w-full" aria-invalid={!!errors.batchId}>
                        <SelectValue placeholder="বেছে নাও" />
                      </SelectTrigger>
                      <SelectContent>
                        {batches.data?.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.batchId]} />
              </Field>
            </div>
            <FieldSet data-invalid={!!errors.chapterIds}>
              <FieldLegend variant="label">অধ্যায়</FieldLegend>
              {!v.subjectId ? (
                <p className="text-sm text-ink-2">আগে বিষয় বেছে নাও।</p>
              ) : (
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {chapters.map((c) => {
                    const checked = v.chapterIds.includes(c.id)
                    return (
                      <li key={c.id} className="flex items-center gap-2.5">
                        <Checkbox
                          id={`ex-ch-${c.id}`}
                          checked={checked}
                          onCheckedChange={(on) => {
                            const cur = form.getValues("chapterIds")
                            const nextIds = on === true ? [...cur.filter((x) => x !== c.id), c.id] : cur.filter((x) => x !== c.id)
                            form.setValue("chapterIds", nextIds, { shouldDirty: true })
                            // Drop questions from chapters that were unticked.
                            if (on !== true) setQuestions(form.getValues("questionIds").filter((id) => (pool.data ?? []).find((q) => q.id === id)?.chapterId !== c.id))
                          }}
                        />
                        <FieldLabel htmlFor={`ex-ch-${c.id}`} className="font-normal">
                          {toBnDigits(c.number)}. {c.name}
                        </FieldLabel>
                      </li>
                    )
                  })}
                </ul>
              )}
              <FieldError errors={[errors.chapterIds]} />
            </FieldSet>
          </FieldGroup>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegTabs
                aria-label="প্রশ্ন বাছাইয়ের ধরন"
                size="sm"
                items={[
                  { value: "manual", label: "নিজে বাছাই" },
                  { value: "random", label: "র‍্যান্ডম" },
                ]}
                value={mode}
                onValueChange={setMode}
              />
              <p className="flex items-center gap-2 font-heading font-semibold" role="status">
                <span className="num">{toBnDigits(v.questionIds.length)}</span>টি প্রশ্ন বাছাই হয়েছে
                {v.questionIds.length > 0 && (
                  <Button type="button" size="xs" variant="ghost" onClick={() => setQuestions([])}>
                    <X aria-hidden="true" /> সব বাদ
                  </Button>
                )}
              </p>
            </div>
            <FieldError errors={[errors.questionIds]} />

            {pool.isPending ? (
              <ListSkeleton rows={4} />
            ) : pool.isError ? (
              <ErrorState compact onRetry={() => pool.refetch()} />
            ) : inChapters.length === 0 ? (
              <EmptyState compact title="এই অধ্যায়গুলোতে প্রশ্নব্যাংকে কোনো প্রশ্ন নেই" description="আগে প্রশ্নব্যাংকে প্রশ্ন যোগ করো।" />
            ) : mode === "random" ? (
              <div className="space-y-3">
                <ul className="divide-y divide-al-2 rounded-[10px] shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                  {v.chapterIds.map((ch) => {
                    const avail = inChapters.filter((q) => q.chapterId === ch).length
                    return (
                      <li key={ch} className="flex flex-wrap items-center gap-3 px-4 py-3">
                        <label htmlFor={`rnd-${ch}`} className="min-w-0 flex-1">
                          <span className="block font-heading font-semibold">{chapterName(ch)}</span>
                          <span className="text-xs text-ink-2">ব্যাংকে {toBnDigits(avail)}টি প্রশ্ন</span>
                        </label>
                        <Input
                          id={`rnd-${ch}`}
                          type="number"
                          min={0}
                          max={avail}
                          inputMode="numeric"
                          className="num w-24"
                          value={counts[ch] ?? ""}
                          placeholder="০"
                          onChange={(e) => setCounts((c) => ({ ...c, [ch]: String(Math.min(avail, Math.max(0, Number(e.target.value) || 0))) }))}
                        />
                      </li>
                    )
                  })}
                </ul>
                <Button type="button" variant="dark" onClick={pickRandom}>
                  <Shuffle aria-hidden="true" /> র‍্যান্ডম বাছাই করো
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative min-w-56 flex-1">
                    <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2" />
                    <label htmlFor="ex-q-search" className="sr-only">
                      প্রশ্ন খুঁজুন
                    </label>
                    <Input id="ex-q-search" type="search" placeholder="খুঁজুন…" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 pl-9" />
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={() => setQuestions([...new Set([...v.questionIds, ...visible.map((q) => q.id)])])}>
                    দেখানো সবগুলো বাছাই
                  </Button>
                </div>
                <ul className="max-h-[28rem] divide-y divide-al-2 overflow-y-auto rounded-[10px] shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                  {visible.map((q) => {
                    const on = v.questionIds.includes(q.id)
                    return (
                      <li key={q.id} className={cn("flex items-start gap-3 px-4 py-3", on && "bg-orange-tint/60")}>
                        <Checkbox id={`ex-q-${q.id}`} checked={on} onCheckedChange={(c) => toggleQ(q.id, c === true)} className="mt-1" />
                        <label htmlFor={`ex-q-${q.id}`} className="min-w-0 flex-1 cursor-pointer space-y-1">
                          <MathText as="div" text={q.text} className="line-clamp-2 text-[15px]" />
                          <span className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
                            {chapterName(q.chapterId)} · {topicName(q.topicId)} <DifficultyBadge d={q.difficulty} />
                          </span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field data-invalid={!!errors.durationMin}>
                <FieldLabel htmlFor="ex-dur">সময় (মিনিট)</FieldLabel>
                <Input id="ex-dur" inputMode="numeric" className="num" aria-invalid={!!errors.durationMin} {...form.register("durationMin")} />
                <FieldError errors={[errors.durationMin]} />
              </Field>
              <Field data-invalid={!!errors.marksPerQuestion}>
                <FieldLabel htmlFor="ex-marks">প্রতি প্রশ্নে নম্বর</FieldLabel>
                <Input id="ex-marks" inputMode="decimal" className="num" aria-invalid={!!errors.marksPerQuestion} {...form.register("marksPerQuestion")} />
                <FieldError errors={[errors.marksPerQuestion]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="ex-neg">নেগেটিভ মার্কিং</FieldLabel>
                <Controller
                  control={form.control}
                  name="negativeMarking"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="ex-neg" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">নেই</SelectItem>
                        <SelectItem value="0.25">প্রতি ভুলে ০.২৫</SelectItem>
                        <SelectItem value="0.5">প্রতি ভুলে ০.৫</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            </div>
            {v.type === "live" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={!!errors.start}>
                  <FieldLabel htmlFor="ex-start">শুরু (বাংলাদেশ সময়)</FieldLabel>
                  <Input id="ex-start" type="datetime-local" aria-invalid={!!errors.start} {...form.register("start")} />
                  <FieldError errors={[errors.start]} />
                </Field>
                <Field data-invalid={!!errors.end}>
                  <FieldLabel htmlFor="ex-end">শেষ (বাংলাদেশ সময়)</FieldLabel>
                  <Input id="ex-end" type="datetime-local" aria-invalid={!!errors.end} {...form.register("end")} />
                  <FieldError errors={[errors.end]} />
                </Field>
              </div>
            )}
            <ul className="divide-y divide-al-2">
              {(
                [
                  ["shuffleQuestions", "প্রশ্নের ক্রম এলোমেলো করো", "প্রত্যেক শিক্ষার্থী আলাদা ক্রমে পাবে"],
                  ["shuffleOptions", "বিকল্পের ক্রম এলোমেলো করো", "ক/খ/গ/ঘ-এর জায়গা বদলাবে"],
                  ...(v.type === "live" ? ([["oneAttempt", "একবারই দেওয়া যাবে", "লাইভ পরীক্ষায় সাধারণত চালু থাকে"]] as const) : []),
                ] as const
              ).map(([name, label, hint]) => (
                <li key={name} className="flex items-center justify-between gap-4 py-3">
                  <label htmlFor={`ex-${name}`}>
                    <span className="block font-heading font-semibold">{label}</span>
                    <span className="block text-sm text-ink-2">{hint}</span>
                  </label>
                  <Controller
                    control={form.control}
                    name={name}
                    render={({ field }) => <Switch id={`ex-${name}`} checked={field.value} onCheckedChange={field.onChange} />}
                  />
                </li>
              ))}
            </ul>
          </FieldGroup>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <dl className="divide-y divide-al-2 rounded-[10px] bg-al-0 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
              {[
                { k: "নাম", val: v.title, s: 0 },
                { k: "ধরন", val: `${v.type === "live" ? "লাইভ" : "প্র্যাকটিস"} · ${v.level.toUpperCase()}`, s: 0 },
                { k: "বিষয়", val: t?.subjects.find((s) => s.id === v.subjectId)?.name ?? "—", s: 0 },
                { k: "অধ্যায়", val: v.chapterIds.map(chapterName).join(", ") || "—", s: 0 },
                { k: "ব্যাচ", val: batches.data?.find((b) => b.id === v.batchId)?.name ?? "—", s: 0 },
                { k: "প্রশ্ন", val: `${toBnDigits(v.questionIds.length)}টি · পূর্ণমান ${toBnDigits(v.questionIds.length * Number(v.marksPerQuestion || 0))}`, s: 1 },
                { k: "সময়", val: formatBnDuration(Number(v.durationMin || 0) * 60), s: 2 },
                ...(v.type === "live"
                  ? [{ k: "খোলা থাকবে", val: v.start && v.end ? `${formatBnDateTime(fromLocalInput(v.start))} — ${formatBnDateTime(fromLocalInput(v.end))}` : "—", s: 2 }]
                  : []),
                { k: "নেগেটিভ", val: v.negativeMarking === "0" ? "নেই" : `প্রতি ভুলে ${toBnDigits(v.negativeMarking)}`, s: 2 },
              ].map((row) => (
                <div key={row.k} className="flex items-center gap-3 px-4 py-2.5">
                  <dt className="w-24 shrink-0 text-sm text-ink-2">{row.k}</dt>
                  <dd className="min-w-0 flex-1 font-semibold break-words">{row.val}</dd>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`${row.k} বদলাও`} onClick={() => goTo(row.s)}>
                    <Pencil aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </dl>
            <p className="text-sm text-ink-2">খসড়া শিক্ষার্থীরা দেখবে না। প্রকাশ করলে নির্ধারিত সময়ে ব্যাচের সবাই দেখবে।</p>
          </div>
        )}
      </form>

      <div className="flex flex-wrap items-center gap-3">
        {step > 0 && (
          <Button variant="outline" onClick={() => goTo(step - 1)}>
            <ArrowLeft aria-hidden="true" /> আগের ধাপ
          </Button>
        )}
        <div className="ml-auto flex flex-wrap gap-3">
          {step < STEPS.length - 1 ? (
            <Button variant="dark" onClick={() => void next()}>
              পরের ধাপ <ArrowRight aria-hidden="true" />
            </Button>
          ) : (
            <>
              <Button variant="outline" disabled={!!saving} onClick={() => void save("draft")}>
                {saving === "draft" ? "সেভ হচ্ছে…" : "খসড়া হিসেবে রাখো"}
              </Button>
              <Button variant="orange" disabled={!!saving} onClick={() => void save("scheduled")}>
                {saving === "scheduled" ? "প্রকাশ হচ্ছে…" : "প্রকাশ করো"}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/** Page 30: create an exam. */
export function NewExamView() {
  return (
    <>
      <PageHeader back={{ href: "/teacher/exams", label: "পরীক্ষা" }} title="নতুন পরীক্ষা" />
      <ExamEditor />
    </>
  )
}

/** Page 30: edit an exam. */
export function EditExamView() {
  const { id } = useParams<{ id: string }>()
  const q = useQuery({ queryKey: qk.teacher.exam(id), queryFn: () => api.teacher.exam(id) })
  if (q.isPending) return <PageSkeleton />
  if (q.isError) return <ErrorState title={q.error.message} onRetry={() => q.refetch()} />
  return (
    <>
      <PageHeader back={{ href: "/teacher/exams", label: "পরীক্ষা" }} title="পরীক্ষা এডিট" lead={q.data.title} />
      <ExamEditor key={q.data.id} initial={q.data} />
    </>
  )
}
