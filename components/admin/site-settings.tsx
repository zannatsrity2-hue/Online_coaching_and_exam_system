"use client"

import * as React from "react"
import { Controller, useFieldArray, useForm, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ArrowDown, ArrowUp, Info, Plus, RotateCcw, Save, Trash2 } from "lucide-react"
import { ErrorState, PageSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PageHeader } from "@/components/layout/page-header"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDateTime, fromDhakaInput, toBnDigits, toDhakaInput } from "@/lib/bn"
import { optionalEmail } from "@/lib/validators"
import type { SiteSettings } from "@/types/admin"

const text = (min: number, max: number, minMsg: string) => z.string().trim().min(min, minMsg).max(max, `${toBnDigits(max)} অক্ষরের মধ্যে`)
const optionalUrl = (msg: string, prefix = "https://") => z.string().trim().refine((v) => v === "" || v.startsWith(prefix), msg)
const intIn = (min: number, max: number) =>
  z.string().regex(/^\d+$/, "সংখ্যা লেখো").refine((v) => Number(v) >= min && Number(v) <= max, `${toBnDigits(min)}–${toBnDigits(max)}-এর মধ্যে`)

const schema = z.object({
  brandName: text(2, 40, "সাইটের নাম লেখো"),
  heroExams: z.array(
    z
      .object({ id: z.enum(["ssc", "hsc", "admission"]), label: text(2, 30, "লেবেল লেখো"), date: z.string().min(1, "তারিখ দাও"), start: z.string().min(1, "তারিখ দাও") })
      .refine((e) => !e.date || !e.start || e.start < e.date, { path: ["start"], message: "প্রস্তুতি শুরু পরীক্ষার আগে হতে হবে" })
  ),
  heroDatesNote: z.string().trim().max(120, "১২০ অক্ষরের মধ্যে"),
  stats: z.array(z.object({ id: z.string(), value: text(1, 12, "সংখ্যা লেখো"), label: text(1, 40, "লেবেল লেখো") })).max(4, "সর্বোচ্চ ৪টি"),
  teachers: z.array(z.object({ id: z.string(), name: text(2, 60, "নাম লেখো"), subject: text(2, 60, "বিষয় লেখো"), institution: text(2, 80, "প্রতিষ্ঠান লেখো") })).max(12),
  testimonials: z.array(z.object({ id: z.string(), quote: text(10, 300, "কমপক্ষে ১০ অক্ষর"), name: text(2, 60, "নাম লেখো"), school: text(2, 80, "প্রতিষ্ঠান লেখো") })).max(12),
  faq: z.array(z.object({ id: z.string(), question: text(5, 150, "প্রশ্ন লেখো"), answer: text(10, 600, "উত্তর লেখো") })).max(12),
  contact: z.object({
    phone: text(5, 30, "ফোন নম্বর লেখো"),
    email: optionalEmail,
    address: z.string().trim().max(200, "২০০ অক্ষরের মধ্যে"),
    officeHours: z.string().trim().max(80, "৮০ অক্ষরের মধ্যে"),
    mapEmbedUrl: optionalUrl("Google Maps-এর embed লিংক দাও (https://www.google.com/maps/embed…)", "https://www.google.com/maps/embed"),
  }),
  social: z.object({ facebook: optionalUrl("https:// দিয়ে শুরু হওয়া লিংক দাও"), youtube: optionalUrl("https:// দিয়ে শুরু হওয়া লিংক দাও") }),
  leaderboard: z.object({ minAnswered: intIn(0, 200), topCount: intIn(5, 50), includePractice: z.boolean() }),
})
type FormIn = z.input<typeof schema>

const HERO_NAME: Record<string, string> = { ssc: "SSC", hsc: "HSC", admission: "ভর্তি" }

function toForm(s: SiteSettings): FormIn {
  return {
    ...s,
    heroExams: s.heroExams.map((e) => ({ ...e, date: toDhakaInput(e.date), start: toDhakaInput(e.start) })),
    leaderboard: { ...s.leaderboard, minAnswered: String(s.leaderboard.minAnswered), topCount: String(s.leaderboard.topCount) },
  }
}

function fromForm(v: FormIn): SiteSettings {
  return {
    ...v,
    heroExams: v.heroExams.map((e) => ({ ...e, date: fromDhakaInput(e.date), start: fromDhakaInput(e.start) })),
    leaderboard: { ...v.leaderboard, minAnswered: Number(v.leaderboard.minAnswered), topCount: Number(v.leaderboard.topCount) },
  }
}

const SECTIONS = [
  { id: "st-brand", label: "নাম ও যোগাযোগ" },
  { id: "st-hero", label: "হিরোর তারিখ" },
  { id: "st-stats", label: "সংখ্যা" },
  { id: "st-teachers", label: "শিক্ষক" },
  { id: "st-testimonials", label: "মতামত" },
  { id: "st-faq", label: "প্রশ্নোত্তর" },
  { id: "st-board", label: "লিডারবোর্ড" },
]

function Section({ id, title, lead, children, action }: { id: string; title: string; lead?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="card-brand scroll-mt-24 space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id={`${id}-t`} className="text-h3">
            {title}
          </h2>
          {lead && <p className="text-sm text-ink-2">{lead}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Frame for one item of a list: number, move up/down and remove. */
function RowFrame({ label, index, count, onMove, onRemove, children }: { label: string; index: number; count: number; onMove: (to: number) => void; onRemove: () => void; children: React.ReactNode }) {
  const name = `${label} ${toBnDigits(index + 1)}`
  return (
    <li className="space-y-3 rounded-card border border-al-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink-2">{name}</span>
        <span className="flex">
          <Button type="button" size="icon" variant="ghost" className="size-9" disabled={index === 0} aria-label={`${name}: উপরে নাও`} onClick={() => onMove(index - 1)}>
            <ArrowUp aria-hidden="true" />
          </Button>
          <Button type="button" size="icon" variant="ghost" className="size-9" disabled={index === count - 1} aria-label={`${name}: নিচে নাও`} onClick={() => onMove(index + 1)}>
            <ArrowDown aria-hidden="true" />
          </Button>
          <Button type="button" size="icon" variant="ghost" className="size-9 text-danger hover:text-danger" aria-label={`${name}: সরাও`} onClick={onRemove}>
            <Trash2 aria-hidden="true" />
          </Button>
        </span>
      </div>
      {children}
    </li>
  )
}

type TextFieldProps = {
  id: string
  label: string
  name: Parameters<UseFormRegister<FormIn>>[0]
  register: UseFormRegister<FormIn>
  error?: { message?: string }
  description?: string
  multiline?: boolean
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]
  type?: string
  className?: string
}
function TextField({ id, label, name, register, error, description, multiline, inputMode, type, className }: TextFieldProps) {
  return (
    <Field data-invalid={!!error} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <Textarea id={id} rows={3} aria-invalid={!!error} {...register(name)} />
      ) : (
        <Input id={id} type={type} inputMode={inputMode} aria-invalid={!!error} {...register(name)} />
      )}
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError errors={[error]} />
    </Field>
  )
}

/** Stats, teachers, testimonials and FAQ share this editor. */
function ListSection<K extends "stats" | "teachers" | "testimonials" | "faq">({
  name,
  control,
  register,
  errors,
  max,
  itemLabel,
  blank,
  fields: cols,
}: {
  name: K
  control: Control<FormIn>
  register: UseFormRegister<FormIn>
  errors: FieldErrors<FormIn>
  max: number
  itemLabel: string
  blank: () => FormIn[K][number]
  fields: { key: string; label: string; multiline?: boolean; wide?: boolean }[]
}) {
  const arr = useFieldArray({ control, name: name as "faq", keyName: "_key" })
  const listErrors = errors[name] as unknown as (Record<string, { message?: string }> | undefined)[] | undefined
  return (
    <>
      {arr.fields.length === 0 ? (
        <p className="rounded-card border border-dashed border-steel p-4 text-center text-sm text-ink-2">তালিকা খালি। হোমপেজে এই অংশটি দেখাবে না।</p>
      ) : (
        <ol className="space-y-3">
          {arr.fields.map((f, i) => (
            <RowFrame key={f._key} label={itemLabel} index={i} count={arr.fields.length} onMove={(to) => arr.move(i, to)} onRemove={() => arr.remove(i)}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {cols.map((c) => (
                  <TextField
                    key={c.key}
                    id={`${name}-${i}-${c.key}`}
                    label={c.label}
                    name={`${name}.${i}.${c.key}` as Parameters<UseFormRegister<FormIn>>[0]}
                    register={register}
                    error={listErrors?.[i]?.[c.key]}
                    multiline={c.multiline}
                    className={c.wide ? "sm:col-span-2" : undefined}
                  />
                ))}
              </div>
            </RowFrame>
          ))}
        </ol>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={arr.fields.length >= max}
        onClick={() => arr.append(blank() as FormIn["faq"][number], { shouldFocus: true })}
      >
        <Plus aria-hidden="true" /> {itemLabel} যোগ করো
      </Button>
    </>
  )
}

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`

function SettingsForm({ settings }: { settings: SiteSettings }) {
  const qc = useQueryClient()
  const [confirmReset, setConfirmReset] = React.useState(false)
  const form = useForm<FormIn>({ resolver: zodResolver(schema), defaultValues: toForm(settings), mode: "onSubmit", reValidateMode: "onChange" })
  const { register, control, formState } = form
  const { errors, isSubmitting, isDirty } = formState

  const submit = form.handleSubmit(
    async (v) => {
      try {
        const saved = await api.admin.saveSettings(fromForm(v))
        qc.setQueryData(qk.admin.settings, saved)
        form.reset(toForm(saved))
        toast.success("সেটিংস সেভ হয়েছে")
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : "সেভ করা যায়নি")
      }
    },
    () => toast.error("কিছু ঘরে ভুল আছে, লাল চিহ্ন দেখো")
  )

  const reset = async () => {
    try {
      const s = await api.admin.resetSettings()
      qc.setQueryData(qk.admin.settings, s)
      form.reset(toForm(s))
      setConfirmReset(false)
      toast.success("শুরুর সেটিংসে ফিরে গেছে")
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "করা যায়নি")
    }
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-6 pb-4">
      <nav aria-label="সেটিংসের অংশ" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-full border border-steel bg-surface px-3 py-1.5 text-sm font-semibold hover:border-peach hover:bg-orange-tint">
            {s.label}
          </a>
        ))}
      </nav>

      <Section id="st-brand" title="নাম ও যোগাযোগ" lead="ফুটার, আমাদের সম্পর্কে পেজ আর পেজ টাইটেলে দেখায়।">
        <FieldGroup>
          <TextField id="st-name" label="সাইটের নাম" name="brandName" register={register} error={errors.brandName} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField id="st-phone" label="ফোন" name="contact.phone" register={register} error={errors.contact?.phone} inputMode="tel" />
            <TextField id="st-email" label="ইমেইল" name="contact.email" register={register} error={errors.contact?.email} type="email" inputMode="email" />
            <TextField id="st-address" label="ঠিকানা" name="contact.address" register={register} error={errors.contact?.address} className="sm:col-span-2" />
            <TextField id="st-hours" label="অফিস সময়" name="contact.officeHours" register={register} error={errors.contact?.officeHours} />
            <TextField
              id="st-map"
              label="Google Maps embed লিংক"
              name="contact.mapEmbedUrl"
              register={register}
              error={errors.contact?.mapEmbedUrl}
              description="Google Maps → শেয়ার → ম্যাপ এম্বেড → src-এর লিংক।"
            />
            <TextField id="st-fb" label="Facebook পেজ" name="social.facebook" register={register} error={errors.social?.facebook} inputMode="url" />
            <TextField id="st-yt" label="YouTube চ্যানেল" name="social.youtube" register={register} error={errors.social?.youtube} inputMode="url" />
          </div>
        </FieldGroup>
      </Section>

      <Section id="st-hero" title="হিরোর তারিখ" lead="হোমপেজের কাউন্টডাউন। সময় বাংলাদেশ সময়ে।">
        <ol className="space-y-3">
          {settings.heroExams.map((e, i) => {
            const err = errors.heroExams?.[i]
            return (
              <li key={e.id} className="space-y-3 rounded-card border border-al-2 p-3">
                <p className="text-sm font-semibold text-ink-2">{HERO_NAME[e.id]}</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <TextField id={`st-h-${e.id}-label`} label="লেবেল" name={`heroExams.${i}.label`} register={register} error={err?.label} />
                  <TextField id={`st-h-${e.id}-date`} label="পরীক্ষা শুরু" name={`heroExams.${i}.date`} register={register} error={err?.date} type="datetime-local" />
                  <TextField id={`st-h-${e.id}-start`} label="প্রস্তুতি শুরু (রুলারের বাম প্রান্ত)" name={`heroExams.${i}.start`} register={register} error={err?.start} type="datetime-local" />
                </div>
              </li>
            )
          })}
        </ol>
        <TextField id="st-note" label="তারিখের নিচের নোট" name="heroDatesNote" register={register} error={errors.heroDatesNote} />
      </Section>

      <Section id="st-stats" title="হোমপেজের সংখ্যা" lead="সর্বোচ্চ ৪টি। আসল সংখ্যা না থাকলে খালি রাখো, অংশটি লুকিয়ে যাবে।">
        <ListSection
          name="stats"
          control={control}
          register={register}
          errors={errors}
          max={4}
          itemLabel="সংখ্যা"
          blank={() => ({ id: uid("stat"), value: "", label: "" })}
          fields={[
            { key: "value", label: "মান (যেমন ১২০০+)" },
            { key: "label", label: "লেবেল" },
          ]}
        />
      </Section>

      <Section id="st-teachers" title="শিক্ষক" lead="হোমপেজ আর আমাদের সম্পর্কে পেজের শিক্ষক কার্ড।">
        <ListSection
          name="teachers"
          control={control}
          register={register}
          errors={errors}
          max={12}
          itemLabel="শিক্ষক"
          blank={() => ({ id: uid("t"), name: "", subject: "", institution: "" })}
          fields={[
            { key: "name", label: "নাম" },
            { key: "subject", label: "বিষয়" },
            { key: "institution", label: "প্রতিষ্ঠান", wide: true },
          ]}
        />
      </Section>

      <Section id="st-testimonials" title="শিক্ষার্থীদের মতামত" lead="শুধু আসল শিক্ষার্থীর অনুমতি নিয়ে তাদের কথা লেখো। খালি থাকলে অংশটি দেখাবে না।">
        <ListSection
          name="testimonials"
          control={control}
          register={register}
          errors={errors}
          max={12}
          itemLabel="মতামত"
          blank={() => ({ id: uid("tm"), quote: "", name: "", school: "" })}
          fields={[
            { key: "quote", label: "মতামত", multiline: true, wide: true },
            { key: "name", label: "নাম" },
            { key: "school", label: "স্কুল / কলেজ" },
          ]}
        />
      </Section>

      <Section id="st-faq" title="প্রশ্নোত্তর (FAQ)">
        <ListSection
          name="faq"
          control={control}
          register={register}
          errors={errors}
          max={12}
          itemLabel="প্রশ্ন"
          blank={() => ({ id: uid("f"), question: "", answer: "" })}
          fields={[
            { key: "question", label: "প্রশ্ন", wide: true },
            { key: "answer", label: "উত্তর", multiline: true, wide: true },
          ]}
        />
      </Section>

      <Section id="st-board" title="লিডারবোর্ডের নিয়ম">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            id="st-min"
            label="র‍্যাংকে আসতে কমপক্ষে কয়টি উত্তর"
            name="leaderboard.minAnswered"
            register={register}
            error={errors.leaderboard?.minAnswered}
            inputMode="numeric"
            description="ওই সময়ে এর কম উত্তর দিলে র‍্যাংকে নাম আসবে না।"
          />
          <TextField id="st-top" label="তালিকায় কতজন দেখাবে" name="leaderboard.topCount" register={register} error={errors.leaderboard?.topCount} inputMode="numeric" />
        </div>
        <Controller
          control={control}
          name="leaderboard.includePractice"
          render={({ field }) => (
            <div className="flex items-start justify-between gap-4 rounded-card border border-al-2 p-3">
              <span className="space-y-0.5">
                <label htmlFor="st-practice" className="block font-semibold">
                  প্র্যাকটিস টেস্টও গুনবে
                </label>
                <span className="block text-sm text-ink-2">বন্ধ থাকলে শুধু লাইভ পরীক্ষার নম্বর হিসাবে আসবে।</span>
              </span>
              <Switch id="st-practice" checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
      </Section>

      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+8px)] z-10 flex flex-wrap items-center justify-between gap-3 rounded-card bg-ink p-3 text-white shadow-lg">
        <p className="text-sm" aria-live="polite">
          {isDirty ? "সেভ না করা পরিবর্তন আছে" : settings.updatedAt ? `শেষ সেভ: ${formatBnDateTime(settings.updatedAt)}` : "শুরুর সেটিংস"}
        </p>
        <span className="flex w-full flex-wrap justify-end gap-2 sm:w-auto">
          <Button type="button" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => setConfirmReset(true)}>
            <RotateCcw aria-hidden="true" /> শুরুর মানে ফেরাও
          </Button>
          <Button type="submit" variant="orange" disabled={isSubmitting || !isDirty}>
            <Save aria-hidden="true" /> {isSubmitting ? "সেভ হচ্ছে…" : "সেভ করো"}
          </Button>
        </span>
      </div>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>শুরুর সেটিংসে ফেরাবে?</DialogTitle>
            <DialogDescription>এখানের সব পরিবর্তন মুছে গিয়ে সাইটের আসল (config/site.ts) মান ফিরে আসবে। এটা ফেরানো যাবে না।</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">বাতিল</Button>
            </DialogClose>
            <Button variant="destructive" onClick={() => void reset()}>
              ফেরাও
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  )
}

/** Page 42: site settings. */
export function SiteSettingsView() {
  const q = useQuery({ queryKey: qk.admin.settings, queryFn: api.admin.settings })
  return (
    <>
      <PageHeader title="সাইট সেটিংস" lead="নাম, যোগাযোগ, হোমপেজের কনটেন্ট আর লিডারবোর্ডের নিয়ম।" />
      <p className="mb-6 flex items-start gap-2 rounded-card bg-warn-tint p-3 text-sm text-ink">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warn" />
        <span>
          ডেমো মোড: সেটিংস শুধু এই ব্রাউজারে সেভ হয়। পাবলিক সাইট এখন <code className="font-mono">config/site.ts</code> থেকে পড়ে; আসল সার্ভার যুক্ত হলে এখানকার পরিবর্তন সাইটে দেখা যাবে।
        </span>
      </p>
      {q.isPending ? (
        <PageSkeleton />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => q.refetch()} />
        </div>
      ) : (
        <SettingsForm key={q.data.updatedAt ?? "default"} settings={q.data} />
      )}
    </>
  )
}
