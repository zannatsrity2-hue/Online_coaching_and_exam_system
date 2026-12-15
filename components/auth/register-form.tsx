"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ArrowLeft, ArrowRight, Pencil } from "lucide-react"
import { Ruler } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useAuth } from "@/components/providers"
import { PasswordInput } from "./password-input"
import { siteConfig } from "@/config/site"
import { ApiError } from "@/lib/api"
import { toBnDigits } from "@/lib/bn"
import { bdPhone, optionalEmail, password, requiredText } from "@/lib/validators"
import { cn } from "@/lib/utils"

const schema = z
  .object({
    name: requiredText("নাম"),
    phone: bdPhone,
    email: optionalEmail,
    password,
    confirm: z.string().min(1, "পাসওয়ার্ড আবার লেখো"),
    level: z.enum(["ssc", "hsc"], { error: "SSC না HSC, বেছে নাও" }),
    examYear: z.string().min(1, "পরীক্ষার বছর বেছে নাও"),
    institution: requiredText("প্রতিষ্ঠানের নাম"),
    batchCode: z.string().trim().max(20, "ব্যাচ কোড ২০ অক্ষরের মধ্যে"),
    terms: z.boolean().refine((v) => v, "শর্তাবলিতে সম্মতি দিতে হবে"),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "দুটি পাসওয়ার্ড মেলেনি", when: () => true })

type In = z.input<typeof schema>
type Out = z.output<typeof schema>

const STEPS: { title: string; fields: FieldPath<In>[] }[] = [
  { title: "তোমার তথ্য", fields: ["name", "phone", "email", "password", "confirm"] },
  { title: "পড়াশোনা", fields: ["level", "examYear", "institution", "batchCode"] },
  { title: "যাচাই", fields: ["terms"] },
]

export function RegisterForm() {
  const router = useRouter()
  const { register: signUp, status } = useAuth()
  const [step, setStep] = React.useState(0)
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "", phone: "", email: "", password: "", confirm: "",
      level: undefined, examYear: "", institution: "", batchCode: "", terms: false,
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })
  const { errors, isSubmitting } = form.formState
  const v = useWatch({ control: form.control })

  // Step checks use trigger(), which doesn't switch on RHF's re-validate-on-change (that starts only
  // after a full submit). So re-check a field as soon as it changes while it shows an error.
  React.useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ name }) => {
          if (!name) return
          const field = name as FieldPath<In>
          if (form.getFieldState(field).error) void form.trigger(field)
          if (field === "password" && form.getFieldState("confirm").error) void form.trigger("confirm")
        },
      }),
    [form]
  )

  const moved = React.useRef(false)
  const goTo = (next: number) => {
    moved.current = true
    setStep(next)
  }
  // After a step change, move focus to the new step's heading so keyboard and screen-reader users land in the right place.
  React.useEffect(() => {
    if (moved.current) headingRef.current?.focus()
  }, [step])

  async function onNext() {
    if (await form.trigger(STEPS[step].fields, { shouldFocus: true })) goTo(step + 1)
  }

  const submit = form.handleSubmit(async (values) => {
    try {
      await signUp({
        name: values.name,
        phone: values.phone,
        email: values.email || undefined,
        password: values.password,
        level: values.level,
        examYear: Number(values.examYear),
        institution: values.institution,
        batchCode: values.batchCode || undefined,
      })
      toast.success("অ্যাকাউন্ট তৈরি হয়েছে। শুভকামনা!")
      router.replace("/dashboard")
    } catch (err) {
      form.setError("root", { message: err instanceof ApiError ? err.message : "রেজিস্ট্রেশন হয়নি। আবার চেষ্টা করো।" })
    }
  })

  return (
    <div className="space-y-8">
      {status === "authenticated" && (
        <p className="rounded-btn bg-warn-tint px-3 py-2 text-sm text-warn">
          তুমি এখন লগইন করা আছো। নতুন অ্যাকাউন্ট খুললে আগেরটা থেকে লগআউট হয়ে যাবে।
        </p>
      )}
      <Ruler
        size="sm"
        value={step / (STEPS.length - 1)}
        majors={STEPS.map((s) => s.title)}
        minorPerGap={5}
        aria-label="রেজিস্ট্রেশনের ধাপ"
        valueText={`ধাপ ${toBnDigits(step + 1)}, মোট ${toBnDigits(STEPS.length)}`}
        className="mx-4"
      />

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (step < STEPS.length - 1) void onNext()
          else void submit()
        }}
      >
        <h2 ref={headingRef} tabIndex={-1} className="text-h3 mb-5 outline-none">
          <span className="num mr-2 text-base text-ink-2">
            {toBnDigits(step + 1)}/{toBnDigits(STEPS.length)}
          </span>
          {STEPS[step].title}
        </h2>

        {step === 0 && (
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="r-name">পুরো নাম</FieldLabel>
              <Input id="r-name" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.phone}>
              <FieldLabel htmlFor="r-phone">মোবাইল নম্বর</FieldLabel>
              <Input id="r-phone" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" aria-invalid={!!errors.phone} {...form.register("phone")} />
              <FieldError errors={[errors.phone]} />
            </Field>
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="r-email">ইমেইল (ঐচ্ছিক)</FieldLabel>
              <Input id="r-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
              <FieldError errors={[errors.email]} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.password}>
                <FieldLabel htmlFor="r-pass">পাসওয়ার্ড</FieldLabel>
                <PasswordInput id="r-pass" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
                <FieldError errors={[errors.password]} />
              </Field>
              <Field data-invalid={!!errors.confirm}>
                <FieldLabel htmlFor="r-confirm">আবার পাসওয়ার্ড</FieldLabel>
                <PasswordInput id="r-confirm" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
                <FieldError errors={[errors.confirm]} />
              </Field>
            </div>
          </FieldGroup>
        )}

        {step === 1 && (
          <FieldGroup>
            <FieldSet data-invalid={!!errors.level}>
              <FieldLegend variant="label">স্তর</FieldLegend>
              <Controller
                control={form.control}
                name="level"
                render={({ field }) => (
                  <RadioGroup value={field.value ?? ""} onValueChange={field.onChange} className="grid grid-cols-2 gap-3" aria-invalid={!!errors.level}>
                    {(["ssc", "hsc"] as const).map((l, i) => (
                      <label
                        key={l}
                        htmlFor={`r-level-${l}`}
                        className={cn(
                          "flex min-h-14 cursor-pointer items-center gap-3 rounded-[10px] bg-surface px-4 shadow-[inset_0_0_0_1px_var(--color-steel)] transition-colors",
                          field.value === l && "bg-orange-tint shadow-[inset_0_0_0_2px_var(--color-orange)]"
                        )}
                      >
                        <RadioGroupItem id={`r-level-${l}`} value={l} ref={i === 0 ? field.ref : undefined} />
                        <span className="num text-lg font-bold">{l.toUpperCase()}</span>
                      </label>
                    ))}
                  </RadioGroup>
                )}
              />
              <FieldError errors={[errors.level]} />
            </FieldSet>
            <Field data-invalid={!!errors.examYear}>
              <FieldLabel htmlFor="r-year">পরীক্ষার বছর</FieldLabel>
              <Controller
                control={form.control}
                name="examYear"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger ref={field.ref} id="r-year" className="w-full" aria-invalid={!!errors.examYear} onBlur={field.onBlur}>
                      <SelectValue placeholder="বছর বেছে নাও" />
                    </SelectTrigger>
                    <SelectContent>
                      {siteConfig.examYears.map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          {toBnDigits(y)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.examYear]} />
            </Field>
            <Field data-invalid={!!errors.institution}>
              <FieldLabel htmlFor="r-inst">স্কুল / কলেজের নাম</FieldLabel>
              <Input id="r-inst" autoComplete="organization" aria-invalid={!!errors.institution} {...form.register("institution")} />
              <FieldError errors={[errors.institution]} />
            </Field>
            <Field data-invalid={!!errors.batchCode}>
              <FieldLabel htmlFor="r-batch">ব্যাচ কোড (ঐচ্ছিক)</FieldLabel>
              <Input id="r-batch" autoCapitalize="characters" placeholder="যেমন SSC27A" aria-invalid={!!errors.batchCode} {...form.register("batchCode")} />
              <FieldDescription>কোচিংয়ে ভর্তি হলে শিক্ষকের দেওয়া কোডটি লেখো; পরেও প্রোফাইল থেকে যোগ করা যাবে।</FieldDescription>
              <FieldError errors={[errors.batchCode]} />
            </Field>
          </FieldGroup>
        )}

        {step === 2 && (
          <FieldGroup>
            <dl className="divide-y divide-al-2 rounded-card bg-al-0 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
              {[
                { k: "নাম", v: v.name, s: 0 },
                { k: "মোবাইল", v: v.phone, s: 0 },
                { k: "ইমেইল", v: v.email || "—", s: 0 },
                { k: "স্তর ও বছর", v: `${(v.level ?? "").toUpperCase()} ${toBnDigits(v.examYear ?? "")}`, s: 1 },
                { k: "প্রতিষ্ঠান", v: v.institution, s: 1 },
                { k: "ব্যাচ কোড", v: v.batchCode || "—", s: 1 },
              ].map((row) => (
                <div key={row.k} className="flex items-center gap-3 px-4 py-3">
                  <dt className="w-20 shrink-0 text-sm text-ink-2 sm:w-28">{row.k}</dt>
                  <dd className="min-w-0 flex-1 font-semibold break-words">{row.v}</dd>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`${row.k} বদলাও`} onClick={() => goTo(row.s)}>
                    <Pencil aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </dl>
            <Field orientation="horizontal" data-invalid={!!errors.terms}>
              <Controller
                control={form.control}
                name="terms"
                render={({ field }) => (
                  <Checkbox id="r-terms" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} aria-invalid={!!errors.terms} />
                )}
              />
              <FieldLabel htmlFor="r-terms" className="font-normal">
                আমি শর্তাবলি পড়েছি এবং রাজি আছি
              </FieldLabel>
            </Field>
            {/* Kept outside the label: an interactive element inside a label muddles the checkbox's name. */}
            <Dialog>
              <DialogTrigger asChild>
                <button type="button" className="-mt-2 w-fit rounded-sm pl-7 text-sm font-semibold text-orange-text underline underline-offset-4">
                  শর্তাবলি পড়ো
                </button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>শর্তাবলি</DialogTitle>
                  <DialogDescription>নমুনা: কোচিং সেন্টারের শর্তাবলি ও গোপনীয়তা নীতির লেখা এখানে বসবে।</DialogDescription>
                </DialogHeader>
              </DialogContent>
            </Dialog>
            <FieldError errors={[errors.terms]} />
            {errors.root && (
              <p role="alert" className="rounded-btn bg-danger-tint px-3 py-2 text-sm text-danger">
                {errors.root.message}
              </p>
            )}
          </FieldGroup>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" onClick={() => goTo(step - 1)}>
              <ArrowLeft aria-hidden="true" />
              আগের ধাপ
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button type="submit" variant="dark" className="ml-auto">
              পরের ধাপ
              <ArrowRight aria-hidden="true" />
            </Button>
          ) : (
            <Button type="submit" variant="orange" disabled={isSubmitting} className="ml-auto">
              {isSubmitting ? "তৈরি হচ্ছে…" : "অ্যাকাউন্ট খোলো"}
            </Button>
          )}
        </div>
      </form>

      <p className="text-center text-[15px] text-ink-2">
        আগে থেকেই অ্যাকাউন্ট আছে?{" "}
        <Link href="/login" className="font-semibold text-orange-text hover:underline">
          লগইন করো
        </Link>
        <br />
        <span className="text-sm">শিক্ষক ও অ্যাডমিন অ্যাকাউন্ট কোচিং থেকে খুলে দেওয়া হয়।</span>
      </p>
    </div>
  )
}
