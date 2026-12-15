"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ImagePlus, Trash2 } from "lucide-react"
import { ErrorState, PageSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { PageHeader } from "@/components/layout/page-header"
import { BOARDS, DIFFICULTY_LABEL, SOURCE_LABEL } from "./question-meta"
import { QuestionPreview, useSyllabusTree } from "./question-bank"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import type { OptionId, Question } from "@/types/question"
import type { QuestionInput } from "@/types/teacher"

const OPTION_IDS = ["a", "b", "c", "d"] as const
const LABELS = { a: "ক", b: "খ", c: "গ", d: "ঘ" } as const
const MAX_IMAGE = 1024 * 1024
const THIS_YEAR = 2026

const schema = z
  .object({
    level: z.enum(["ssc", "hsc"], { error: "স্তর বেছে নাও" }),
    subjectId: z.string().min(1, "বিষয় বেছে নাও"),
    chapterId: z.string().min(1, "অধ্যায় বেছে নাও"),
    topicId: z.string().min(1, "টপিক বেছে নাও"),
    text: z.string().trim().min(5, "প্রশ্ন অন্তত ৫ অক্ষরের হতে হবে"),
    imageUrl: z.string().optional(),
    options: z.array(z.object({ text: z.string().trim().min(1, "বিকল্প খালি রাখা যাবে না") })).length(4),
    correct: z.enum(OPTION_IDS, { error: "সঠিক উত্তর বেছে নাও" }),
    explanation: z.string().trim().min(5, "ব্যাখ্যা অন্তত ৫ অক্ষরের লেখো"),
    sourceType: z.enum(["board", "school", "college"]),
    board: z.string(),
    year: z.string(),
    sourceName: z.string(),
    difficulty: z.enum(["easy", "medium", "hard"]),
  })
  // Separate refinements with when: always, so these show together with the other errors on the first submit.
  .refine((v) => v.sourceType !== "board" || !!v.board, { path: ["board"], message: "বোর্ড বেছে নাও", when: () => true })
  .refine(
    (v) => v.sourceType !== "board" || (/^\d{4}$/.test(v.year ?? "") && Number(v.year) >= 2000 && Number(v.year) <= THIS_YEAR),
    { path: ["year"], message: `সাল ২০০০–${toBnDigits(THIS_YEAR)}-এর মধ্যে লেখো`, when: () => true }
  )
  .refine((v) => v.sourceType === "board" || !!v.sourceName?.trim(), { path: ["sourceName"], message: "প্রতিষ্ঠানের নাম লেখো", when: () => true })

type FormIn = z.input<typeof schema>
type FormOut = z.output<typeof schema>

function toDefaults(q?: Question): FormIn {
  return {
    level: q?.level ?? "ssc",
    subjectId: q?.subjectId ?? "",
    chapterId: q?.chapterId ?? "",
    topicId: q?.topicId ?? "",
    text: q?.text ?? "",
    imageUrl: q?.imageUrl,
    options: OPTION_IDS.map((id) => ({ text: q?.options.find((o) => o.id === id)?.text ?? "" })),
    correct: q?.correct ?? ("" as unknown as OptionId),
    explanation: q?.explanation ?? "",
    sourceType: q?.source.type ?? "board",
    board: q?.source.type === "board" ? q.source.board : "",
    year: q?.source.type === "board" ? String(q.source.year) : "",
    sourceName: q && q.source.type !== "board" ? q.source.name : "",
    difficulty: q?.difficulty ?? "medium",
  }
}

function toInput(v: FormOut): QuestionInput {
  return {
    level: v.level,
    subjectId: v.subjectId,
    chapterId: v.chapterId,
    topicId: v.topicId,
    text: v.text,
    imageUrl: v.imageUrl,
    options: OPTION_IDS.map((id, i) => ({ id, text: v.options[i].text })),
    correct: v.correct,
    explanation: v.explanation,
    source: v.sourceType === "board" ? { type: "board", board: v.board, year: Number(v.year) } : { type: v.sourceType, name: v.sourceName.trim() },
    difficulty: v.difficulty,
  }
}

function QuestionForm({ initial }: { initial?: Question }) {
  const router = useRouter()
  const qc = useQueryClient()
  const tree = useSyllabusTree()
  const fileRef = React.useRef<HTMLInputElement>(null)
  const form = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(schema), defaultValues: toDefaults(initial) })
  const { errors, isSubmitting } = form.formState
  const v = useWatch({ control: form.control })

  const subjects = (tree.data?.subjects ?? []).filter((s) => s.level === v.level)
  const chapters = (tree.data?.chapters ?? []).filter((c) => c.subjectId === v.subjectId)
  const topics = (tree.data?.topics ?? []).filter((t) => t.chapterId === v.chapterId)

  function pickImage(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith("image/")) return toast.error("শুধু ছবি দেওয়া যাবে")
    if (file.size > MAX_IMAGE) return toast.error("ছবি ১ MB-এর কম হতে হবে")
    const r = new FileReader()
    r.onload = () => typeof r.result === "string" && form.setValue("imageUrl", r.result, { shouldDirty: true })
    r.readAsDataURL(file)
  }

  // Live preview built from whatever is typed so far (invalid parts just show blank).
  const preview: Question = {
    id: "preview",
    level: v.level ?? "ssc",
    subjectId: v.subjectId ?? "",
    chapterId: v.chapterId ?? "",
    topicId: v.topicId ?? "",
    text: v.text || "প্রশ্নের লেখা এখানে দেখাবে",
    imageUrl: v.imageUrl,
    options: OPTION_IDS.map((id, i) => ({ id, text: v.options?.[i]?.text || "—" })),
    correct: (v.correct || "z") as OptionId,
    explanation: v.explanation || "—",
    source: { type: "school", name: "" },
    difficulty: v.difficulty ?? "medium",
    createdAt: "",
  }

  const submit = form.handleSubmit(async (values) => {
    try {
      const input = toInput(values)
      if (initial) await api.questions.update(initial.id, input)
      else await api.questions.create(input)
      void qc.invalidateQueries({ queryKey: qk.questions.all })
      void qc.invalidateQueries({ queryKey: qk.teacher.dashboard })
      toast.success(initial ? "প্রশ্ন আপডেট হয়েছে" : "প্রশ্ন যোগ হয়েছে")
      router.push("/teacher/questions")
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "সেভ করা যায়নি")
    }
  })

  if (tree.isError) return <ErrorState onRetry={() => tree.refetch()} />

  return (
    <form noValidate onSubmit={submit} className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        {/* Where the question belongs */}
        <section aria-labelledby="qf-place" className="card-brand space-y-4 p-5">
          <h2 id="qf-place" className="text-h3">
            সিলেবাসে কোথায়
          </h2>
          <FieldGroup>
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
                      form.setValue("chapterId", "")
                      form.setValue("topicId", "")
                    }}
                    className="flex gap-6"
                  >
                    {(["ssc", "hsc"] as const).map((l) => (
                      <div key={l} className="flex items-center gap-2">
                        <RadioGroupItem id={`qf-level-${l}`} value={l} />
                        <FieldLabel htmlFor={`qf-level-${l}`} className="num">
                          {l.toUpperCase()}
                        </FieldLabel>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              />
            </FieldSet>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Field data-invalid={!!errors.subjectId}>
                <FieldLabel htmlFor="qf-subject">বিষয়</FieldLabel>
                <Controller
                  control={form.control}
                  name="subjectId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val)
                        form.setValue("chapterId", "")
                        form.setValue("topicId", "")
                      }}
                    >
                      <SelectTrigger id="qf-subject" ref={field.ref} className="w-full" aria-invalid={!!errors.subjectId}>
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
              <Field data-invalid={!!errors.chapterId}>
                <FieldLabel htmlFor="qf-chapter">অধ্যায়</FieldLabel>
                <Controller
                  control={form.control}
                  name="chapterId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      disabled={!v.subjectId}
                      onValueChange={(val) => {
                        field.onChange(val)
                        form.setValue("topicId", "")
                      }}
                    >
                      <SelectTrigger id="qf-chapter" ref={field.ref} className="w-full" aria-invalid={!!errors.chapterId}>
                        <SelectValue placeholder={v.subjectId ? "বেছে নাও" : "আগে বিষয়"} />
                      </SelectTrigger>
                      <SelectContent>
                        {chapters.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {toBnDigits(c.number)}. {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.chapterId]} />
              </Field>
              <Field data-invalid={!!errors.topicId}>
                <FieldLabel htmlFor="qf-topic">টপিক</FieldLabel>
                <Controller
                  control={form.control}
                  name="topicId"
                  render={({ field }) => (
                    <Select value={field.value} disabled={!v.chapterId} onValueChange={field.onChange}>
                      <SelectTrigger id="qf-topic" ref={field.ref} className="w-full" aria-invalid={!!errors.topicId}>
                        <SelectValue placeholder={v.chapterId ? "বেছে নাও" : "আগে অধ্যায়"} />
                      </SelectTrigger>
                      <SelectContent>
                        {topics.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.topicId]} />
              </Field>
            </div>
          </FieldGroup>
        </section>

        {/* The question itself */}
        <section aria-labelledby="qf-body" className="card-brand space-y-4 p-5">
          <h2 id="qf-body" className="text-h3">
            প্রশ্ন ও বিকল্প
          </h2>
          <FieldGroup>
            <Field data-invalid={!!errors.text}>
              <FieldLabel htmlFor="qf-text">প্রশ্ন</FieldLabel>
              <Textarea id="qf-text" rows={4} aria-invalid={!!errors.text} {...form.register("text")} />
              <FieldDescription>
                বাংলা বা ইংরেজিতে লেখো। গণিত: লাইনের ভিতরে <code className="font-mono">$v = u + at$</code>, আলাদা লাইনে <code className="font-mono">$$...$$</code>।
              </FieldDescription>
              <FieldError errors={[errors.text]} />
            </Field>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <ImagePlus aria-hidden="true" /> {v.imageUrl ? "ছবি বদলাও" : "ছবি যোগ করো"}
              </Button>
              {v.imageUrl && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.imageUrl} alt="প্রশ্নের ছবি" className="h-16 rounded-btn object-contain shadow-card" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => form.setValue("imageUrl", undefined, { shouldDirty: true })}>
                    <Trash2 aria-hidden="true" /> সরাও
                  </Button>
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  pickImage(e.target.files?.[0])
                  e.target.value = ""
                }}
              />
            </div>

            <FieldSet data-invalid={!!errors.correct}>
              <FieldLegend variant="label">বিকল্প (সঠিকটা বেছে দাও)</FieldLegend>
              <Controller
                control={form.control}
                name="correct"
                render={({ field }) => (
                  <RadioGroup value={field.value} onValueChange={field.onChange} className="grid gap-3" aria-label="সঠিক উত্তর">
                    {OPTION_IDS.map((id, i) => (
                      <div key={id} className="flex items-start gap-3">
                        <RadioGroupItem id={`qf-correct-${id}`} value={id} className="mt-3.5" aria-label={`বিকল্প ${LABELS[id]} সঠিক`} />
                        <Field data-invalid={!!errors.options?.[i]?.text} className="flex-1">
                          <FieldLabel htmlFor={`qf-opt-${id}`} className="sr-only">
                            বিকল্প {LABELS[id]}
                          </FieldLabel>
                          <div className="flex items-center gap-2">
                            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-al-0 font-heading text-sm font-bold shadow-[inset_0_0_0_1px_var(--color-al-2)]">
                              {LABELS[id]}
                            </span>
                            <Input id={`qf-opt-${id}`} aria-invalid={!!errors.options?.[i]?.text} {...form.register(`options.${i}.text`)} />
                          </div>
                          <FieldError errors={[errors.options?.[i]?.text]} />
                        </Field>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              />
              <FieldError errors={[errors.correct]} />
            </FieldSet>

            <Field data-invalid={!!errors.explanation}>
              <FieldLabel htmlFor="qf-expl">ব্যাখ্যা</FieldLabel>
              <Textarea id="qf-expl" rows={3} aria-invalid={!!errors.explanation} {...form.register("explanation")} />
              <FieldError errors={[errors.explanation]} />
            </Field>
          </FieldGroup>
        </section>

        {/* Source and difficulty */}
        <section aria-labelledby="qf-meta" className="card-brand space-y-4 p-5">
          <h2 id="qf-meta" className="text-h3">
            উৎস ও কঠিনতা
          </h2>
          <FieldGroup>
            <FieldSet>
              <FieldLegend variant="label">উৎস</FieldLegend>
              <Controller
                control={form.control}
                name="sourceType"
                render={({ field }) => (
                  <RadioGroup value={field.value} onValueChange={field.onChange} className="flex flex-wrap gap-6">
                    {(["board", "school", "college"] as const).map((s) => (
                      <div key={s} className="flex items-center gap-2">
                        <RadioGroupItem id={`qf-src-${s}`} value={s} />
                        <FieldLabel htmlFor={`qf-src-${s}`}>{SOURCE_LABEL[s]}</FieldLabel>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              />
            </FieldSet>
            {v.sourceType === "board" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={!!errors.board}>
                  <FieldLabel htmlFor="qf-board">বোর্ড</FieldLabel>
                  <Controller
                    control={form.control}
                    name="board"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="qf-board" ref={field.ref} className="w-full" aria-invalid={!!errors.board}>
                          <SelectValue placeholder="বেছে নাও" />
                        </SelectTrigger>
                        <SelectContent>
                          {BOARDS.map((b) => (
                            <SelectItem key={b} value={b}>
                              {b}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError errors={[errors.board]} />
                </Field>
                <Field data-invalid={!!errors.year}>
                  <FieldLabel htmlFor="qf-year">সাল</FieldLabel>
                  <Input id="qf-year" inputMode="numeric" maxLength={4} placeholder="2024" className="num" aria-invalid={!!errors.year} {...form.register("year")} />
                  <FieldError errors={[errors.year]} />
                </Field>
              </div>
            ) : (
              <Field data-invalid={!!errors.sourceName}>
                <FieldLabel htmlFor="qf-srcname">{v.sourceType === "school" ? "স্কুলের নাম" : "কলেজের নাম"}</FieldLabel>
                <Input id="qf-srcname" aria-invalid={!!errors.sourceName} {...form.register("sourceName")} />
                <FieldError errors={[errors.sourceName]} />
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor="qf-diff">কঠিনতা</FieldLabel>
              <Controller
                control={form.control}
                name="difficulty"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="qf-diff" className="w-full sm:w-56">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(["easy", "medium", "hard"] as const).map((d) => (
                        <SelectItem key={d} value={d}>
                          {DIFFICULTY_LABEL[d]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </FieldGroup>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="dark" disabled={isSubmitting}>
            {isSubmitting ? "সেভ হচ্ছে…" : initial ? "আপডেট করো" : "প্রশ্ন যোগ করো"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push("/teacher/questions")}>
            বাতিল
          </Button>
        </div>
      </div>

      <aside aria-labelledby="qf-preview" className="xl:sticky xl:top-24 xl:self-start">
        <div className="card-brand space-y-3 p-5">
          <h2 id="qf-preview" className="font-heading font-bold">
            লাইভ প্রিভিউ
          </h2>
          <p className="text-xs text-ink-2">শিক্ষার্থী যেভাবে দেখবে (KaTeX সহ)।</p>
          <QuestionPreview q={preview} />
          {v.text && /\$/.test(v.text) && (
            <p className="text-xs text-ink-2">
              গণিত ঠিকমতো না দেখালে <code className="font-mono">$</code> চিহ্নগুলো জোড়ায় জোড়ায় আছে কি না দেখো।
            </p>
          )}
        </div>
      </aside>
    </form>
  )
}

/** Page 27: add a question. */
export function NewQuestionView() {
  return (
    <>
      <PageHeader back={{ href: "/teacher/questions", label: "প্রশ্নব্যাংক" }} title="নতুন প্রশ্ন" />
      <QuestionForm />
    </>
  )
}

/** Page 27: edit a question. */
export function EditQuestionView() {
  const { id } = useParams<{ id: string }>()
  const q = useQuery({ queryKey: qk.questions.detail(id), queryFn: () => api.questions.get(id) })
  if (q.isPending) return <PageSkeleton />
  if (q.isError) return <ErrorState title={q.error.message} onRetry={() => q.refetch()} />
  return (
    <>
      <PageHeader back={{ href: "/teacher/questions", label: "প্রশ্নব্যাংক" }} title="প্রশ্ন এডিট" />
      <QuestionForm key={q.data.id} initial={q.data} />
    </>
  )
}
