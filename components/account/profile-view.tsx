"use client"

import * as React from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Camera, Trash2 } from "lucide-react"
import { ErrorState, PageSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { PasswordInput } from "@/components/auth/password-input"
import { useAuth } from "@/components/providers"
import { PageHeader } from "@/components/layout/page-header"
import { siteConfig } from "@/config/site"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import { roleLabel } from "@/lib/routes"
import { initials } from "@/lib/utils"
import { optionalEmail, password, requiredText } from "@/lib/validators"
import type { NotificationPrefs, ProfileUpdateInput, User } from "@/types/user"

const MAX_PHOTO = 1024 * 1024

function Section({ id, title, lead, children }: { id: string; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="card-brand space-y-5 p-5 sm:p-6">
      <div>
        <h2 id={id} className="text-h3">
          {title}
        </h2>
        {lead && <p className="text-sm text-ink-2">{lead}</p>}
      </div>
      {children}
    </section>
  )
}

function useUpdateProfile() {
  return useMutation({
    mutationFn: (input: ProfileUpdateInput) => api.profile.update(input),
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "সেভ করা যায়নি"),
  })
}

/* ---------------- photo ---------------- */
function PhotoSection({ user }: { user: User }) {
  const update = useUpdateProfile()
  const fileRef = React.useRef<HTMLInputElement>(null)

  function pick(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith("image/")) return toast.error("শুধু ছবি দেওয়া যাবে")
    if (file.size > MAX_PHOTO) return toast.error("ছবি ১ MB-এর কম হতে হবে")
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") update.mutate({ avatarUrl: reader.result }, { onSuccess: () => toast.success("ছবি বদলানো হয়েছে") })
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink font-heading text-2xl font-bold text-white">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="তোমার ছবি" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true">{initials(user.name)}</span>
        )}
      </span>
      <div className="space-y-2">
        <p className="font-heading text-xl font-bold">{user.name}</p>
        <p className="text-sm text-ink-2">
          {roleLabel[user.role]} · <span className="num">{user.phone}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={update.isPending} onClick={() => fileRef.current?.click()}>
            <Camera aria-hidden="true" /> ছবি বদলাও
          </Button>
          {user.avatarUrl && (
            <Button size="sm" variant="ghost" disabled={update.isPending} onClick={() => update.mutate({ avatarUrl: undefined }, { onSuccess: () => toast.success("ছবি সরানো হয়েছে") })}>
              <Trash2 aria-hidden="true" /> সরাও
            </Button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            pick(e.target.files?.[0])
            e.target.value = ""
          }}
        />
      </div>
    </div>
  )
}

/* ---------------- personal info ---------------- */
const infoSchema = z.object({
  name: requiredText("নাম"),
  email: optionalEmail,
  institution: z.string().trim().max(120, "১২০ অক্ষরের মধ্যে লেখো"),
  level: z.enum(["ssc", "hsc"]).optional(),
  examYear: z.string().optional(),
})

function InfoForm({ user }: { user: User }) {
  const update = useUpdateProfile()
  const isStudent = user.role === "student"
  const batches = useQuery({ queryKey: qk.myBatches, queryFn: api.batches.mine })
  const form = useForm<z.input<typeof infoSchema>, unknown, z.output<typeof infoSchema>>({
    resolver: zodResolver(infoSchema),
    defaultValues: {
      name: user.name,
      email: user.email ?? "",
      institution: user.institution ?? "",
      level: user.level,
      examYear: user.examYear ? String(user.examYear) : undefined,
    },
  })
  const { errors, isSubmitting, isDirty } = form.formState

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(async (v) => {
        try {
          const next = await update.mutateAsync({
            name: v.name,
            email: v.email || undefined,
            institution: v.institution,
            ...(isStudent ? { level: v.level, examYear: v.examYear ? Number(v.examYear) : undefined } : {}),
          })
          form.reset({ name: next.name, email: next.email ?? "", institution: next.institution ?? "", level: next.level, examYear: next.examYear ? String(next.examYear) : undefined })
          toast.success("তথ্য সেভ হয়েছে")
        } catch {
          /* toast shown by the mutation */
        }
      })}
    >
      <FieldGroup>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="p-name">নাম</FieldLabel>
            <Input id="p-name" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="p-phone">মোবাইল নম্বর</FieldLabel>
            <Input id="p-phone" value={user.phone} readOnly disabled className="num" />
            <FieldDescription>নম্বর বদলাতে কোচিংয়ে যোগাযোগ করো।</FieldDescription>
          </Field>
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="p-email">ইমেইল (ঐচ্ছিক)</FieldLabel>
            <Input id="p-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
            <FieldError errors={[errors.email]} />
          </Field>
          <Field data-invalid={!!errors.institution}>
            <FieldLabel htmlFor="p-inst">স্কুল / কলেজ / প্রতিষ্ঠান</FieldLabel>
            <Input id="p-inst" autoComplete="organization" aria-invalid={!!errors.institution} {...form.register("institution")} />
            <FieldError errors={[errors.institution]} />
          </Field>
        </div>

        {isStudent && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldSet>
              <FieldLegend variant="label">স্তর</FieldLegend>
              <Controller
                control={form.control}
                name="level"
                render={({ field }) => (
                  <RadioGroup value={field.value ?? ""} onValueChange={field.onChange} className="flex gap-6">
                    {(["ssc", "hsc"] as const).map((l) => (
                      <div key={l} className="flex items-center gap-2">
                        <RadioGroupItem id={`p-level-${l}`} value={l} />
                        <FieldLabel htmlFor={`p-level-${l}`} className="num">
                          {l.toUpperCase()}
                        </FieldLabel>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              />
            </FieldSet>
            <Field>
              <FieldLabel htmlFor="p-year">পরীক্ষার বছর</FieldLabel>
              <Controller
                control={form.control}
                name="examYear"
                render={({ field }) => (
                  <Select value={field.value ?? ""} onValueChange={field.onChange}>
                    <SelectTrigger id="p-year" className="w-full">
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
            </Field>
          </div>
        )}

        <div>
          <p className="mb-1.5 text-sm font-medium">ব্যাচ</p>
          <p className="text-[15px] text-ink-2">
            {batches.isPending ? "…" : batches.data?.length ? batches.data.map((b) => b.name).join(", ") : "কোনো ব্যাচে যুক্ত নেই"}
          </p>
        </div>

        <Button type="submit" variant="dark" className="w-fit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? "সেভ হচ্ছে…" : "সেভ করো"}
        </Button>
      </FieldGroup>
    </form>
  )
}

/* ---------------- password ---------------- */
const pwSchema = z
  .object({ current: z.string().min(1, "বর্তমান পাসওয়ার্ড লেখো"), next: password, confirm: z.string().min(1, "নতুন পাসওয়ার্ড আবার লেখো") })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "দুটি পাসওয়ার্ড মেলেনি", when: () => true })

function PasswordForm() {
  const form = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema), defaultValues: { current: "", next: "", confirm: "" } })
  const { errors, isSubmitting } = form.formState
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(async (v) => {
        try {
          await api.profile.changePassword({ current: v.current, next: v.next })
          toast.success("পাসওয়ার্ড বদলানো হয়েছে")
          form.reset()
        } catch (e) {
          form.setError("current", { message: e instanceof ApiError ? e.message : "পাসওয়ার্ড বদলানো যায়নি" })
        }
      })}
    >
      <FieldGroup>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field data-invalid={!!errors.current}>
            <FieldLabel htmlFor="pw-current">বর্তমান পাসওয়ার্ড</FieldLabel>
            <PasswordInput id="pw-current" autoComplete="current-password" aria-invalid={!!errors.current} {...form.register("current")} />
            <FieldError errors={[errors.current]} />
          </Field>
          <Field data-invalid={!!errors.next}>
            <FieldLabel htmlFor="pw-next">নতুন পাসওয়ার্ড</FieldLabel>
            <PasswordInput id="pw-next" autoComplete="new-password" aria-invalid={!!errors.next} {...form.register("next")} />
            <FieldError errors={[errors.next]} />
          </Field>
          <Field data-invalid={!!errors.confirm}>
            <FieldLabel htmlFor="pw-confirm">আবার নতুন পাসওয়ার্ড</FieldLabel>
            <PasswordInput id="pw-confirm" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
            <FieldError errors={[errors.confirm]} />
          </Field>
        </div>
        <Button type="submit" variant="dark" className="w-fit" disabled={isSubmitting}>
          {isSubmitting ? "বদলানো হচ্ছে…" : "পাসওয়ার্ড বদলাও"}
        </Button>
      </FieldGroup>
    </form>
  )
}

/* ---------------- notification preferences ---------------- */
function PrefsSection({ role }: { role: User["role"] }) {
  const qc = useQueryClient()
  const prefs = useQuery({ queryKey: qk.prefs, queryFn: api.profile.prefs })
  const save = useMutation({
    mutationFn: (p: NotificationPrefs) => api.profile.updatePrefs(p),
    onMutate: (p) => {
      const prev = qc.getQueryData<NotificationPrefs>(qk.prefs)
      qc.setQueryData(qk.prefs, p)
      return { prev }
    },
    onError: (_e, _p, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.prefs, ctx.prev)
      toast.error("সেভ করা যায়নি")
    },
  })
  const rows: { key: keyof NotificationPrefs; label: string; hint: string }[] = [
    { key: "examReminders", label: "পরীক্ষার রিমাইন্ডার", hint: "লাইভ পরীক্ষা শুরুর আগে" },
    { key: "results", label: role === "teacher" ? "পরীক্ষার রিপোর্ট" : "ফলাফল", hint: role === "teacher" ? "লাইভ পরীক্ষা শেষ হলে" : "ফলাফল প্রকাশ হলে" },
    { key: "doubtReplies", label: role === "teacher" ? "নতুন সন্দেহ" : "সন্দেহের উত্তর", hint: role === "teacher" ? "শিক্ষার্থী প্রশ্ন করলে" : "শিক্ষক উত্তর দিলে" },
    { key: "notices", label: "নোটিশ", hint: "কোচিংয়ের ঘোষণা" },
  ]
  if (prefs.isError) return <ErrorState compact onRetry={() => prefs.refetch()} />
  return (
    <ul className="divide-y divide-al-2">
      {rows.map((r) => (
        <li key={r.key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
          <label htmlFor={`pref-${r.key}`} className="min-w-0">
            <span className="block font-heading font-semibold">{r.label}</span>
            <span className="block text-sm text-ink-2">{r.hint}</span>
          </label>
          <Switch
            id={`pref-${r.key}`}
            disabled={!prefs.data}
            checked={prefs.data?.[r.key] ?? false}
            onCheckedChange={(v) => prefs.data && save.mutate({ ...prefs.data, [r.key]: v })}
          />
        </li>
      ))}
    </ul>
  )
}

/* ---------------- leaderboard visibility (students) ---------------- */
function LeaderboardToggle({ user }: { user: User }) {
  const update = useUpdateProfile()
  const qc = useQueryClient()
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor="show-lb" className="min-w-0">
        <span className="block font-heading font-semibold">লিডারবোর্ডে আমার নাম দেখাও</span>
        <span className="block text-sm text-ink-2">বন্ধ রাখলে অন্যরা তোমার র‍্যাংক দেখবে, কিন্তু নাম দেখবে না।</span>
      </label>
      <Switch
        id="show-lb"
        checked={user.showOnLeaderboard}
        disabled={update.isPending}
        onCheckedChange={(v) =>
          update.mutate(
            { showOnLeaderboard: v },
            {
              onSuccess: () => {
                void qc.invalidateQueries({ queryKey: ["leaderboard"] })
                toast.success(v ? "লিডারবোর্ডে নাম দেখাবে" : "লিডারবোর্ডে নাম লুকানো থাকবে")
              },
            }
          )
        }
      />
    </div>
  )
}

/** Page 24: profile and settings (students and teachers). */
export function ProfileView() {
  const { user, status } = useAuth()
  if (status !== "authenticated" || !user) return <PageSkeleton />

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="প্রোফাইল ও সেটিংস" />
      <Section id="photo-title" title="প্রোফাইল">
        <PhotoSection user={user} />
      </Section>
      <Section id="info-title" title="ব্যক্তিগত তথ্য">
        <InfoForm key={user.id} user={user} />
      </Section>
      <Section id="pw-title" title="পাসওয়ার্ড বদলাও">
        <PasswordForm />
      </Section>
      <Section id="prefs-title" title="নোটিফিকেশন" lead="কোন কোন বিষয়ে নোটিফিকেশন পেতে চাও।">
        <PrefsSection role={user.role} />
      </Section>
      {user.role === "student" && (
        <Section id="lb-title" title="গোপনীয়তা">
          <LeaderboardToggle user={user} />
        </Section>
      )}
    </div>
  )
}
