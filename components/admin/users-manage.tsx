"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Ban, CircleCheck, KeyRound, MoreHorizontal, Pencil, Search, UserPlus } from "lucide-react"
import { EmptyState, ErrorState, SegTabs, TableSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PageHeader } from "@/components/layout/page-header"
import { siteConfig } from "@/config/site"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import { bdPhone, optionalEmail } from "@/lib/validators"
import { cn, initials } from "@/lib/utils"
import type { AdminUser } from "@/types/admin"
import type { Level, Subject } from "@/types/syllabus"

type RoleTab = "student" | "teacher"
const PAGE = 15

const schema = z
  .object({
    role: z.enum(["student", "teacher"]),
    name: z.string().trim().min(2, "নাম লেখো"),
    phone: bdPhone,
    email: optionalEmail,
    institution: z.string().trim().max(120, "১২০ অক্ষরের মধ্যে"),
    level: z.enum(["ssc", "hsc"]).optional(),
    examYear: z.string(),
    batchIds: z.array(z.string()),
    subjectIds: z.array(z.string()),
  })
  .refine((v) => v.role !== "student" || !!v.level, { path: ["level"], message: "স্তর বেছে নাও", when: () => true })
  .refine((v) => v.role !== "student" || !!v.examYear, { path: ["examYear"], message: "পরীক্ষার বছর বেছে নাও", when: () => true })
  .refine((v) => v.role !== "teacher" || v.subjectIds.length > 0, { path: ["subjectIds"], message: "অন্তত একটি বিষয় বেছে নাও", when: () => true })
type FormIn = z.input<typeof schema>

/** Toggle one id in a form array field, reading the live value so quick clicks never drop one. */
function toggleIn(list: string[], id: string, on: boolean) {
  const rest = list.filter((x) => x !== id)
  return on ? [...rest, id] : rest
}

function UserDialog({ user, defaultRole, open, onOpenChange }: { user: AdminUser | null; defaultRole: RoleTab; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient()
  const batches = useQuery({ queryKey: qk.admin.batches, queryFn: api.admin.batches })
  const tree = useQuery({ queryKey: qk.syllabus.tree, queryFn: api.syllabus.tree })
  const form = useForm<FormIn>({
    resolver: zodResolver(schema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      role: (user?.role as RoleTab | undefined) ?? defaultRole,
      name: user?.name ?? "",
      phone: user?.phone === "01XXXXXXXXX" ? "" : (user?.phone ?? ""),
      email: user?.email ?? "",
      institution: user?.institution ?? "",
      level: user?.level,
      examYear: user?.examYear ? String(user.examYear) : "",
      batchIds: user?.batchIds ?? [],
      subjectIds: user?.subjectIds ?? [],
    },
  })
  const { errors, isSubmitting } = form.formState
  const v = useWatch({ control: form.control })
  const isStudent = v.role === "student"
  const batchChoices = (batches.data ?? []).filter((b) => !isStudent || !v.level || b.level === v.level)

  const submit = form.handleSubmit(async (val) => {
    try {
      await api.admin.saveUser(
        {
          role: val.role,
          name: val.name,
          phone: val.phone,
          email: val.email,
          institution: val.institution,
          level: val.role === "student" ? (val.level as Level) : undefined,
          examYear: val.role === "student" ? Number(val.examYear) : undefined,
          // A student's batches must match their level.
          batchIds: val.role === "student" ? val.batchIds.filter((id) => batches.data?.find((b) => b.id === id)?.level === val.level) : val.batchIds,
          subjectIds: val.role === "teacher" ? val.subjectIds : undefined,
        },
        user?.id
      )
      void qc.invalidateQueries({ queryKey: qk.admin.all })
      toast.success(user ? "তথ্য আপডেট হয়েছে" : "ব্যবহারকারী যোগ হয়েছে")
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "সেভ করা যায়নি")
    }
  })

  const subjectsByLevel = (lv: Level): Subject[] => (tree.data?.subjects ?? []).filter((s) => s.level === lv)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{user ? "তথ্য এডিট" : "নতুন ব্যবহারকারী"}</DialogTitle>
          <DialogDescription>{user ? user.name : "শিক্ষার্থী বা শিক্ষকের অ্যাকাউন্ট তৈরি করো। পাসওয়ার্ড সেট করার লিংক SMS-এ যাবে।"}</DialogDescription>
        </DialogHeader>
        <form id="user-form" noValidate onSubmit={submit}>
          <FieldGroup>
            {!user && (
              <FieldSet>
                <FieldLegend variant="label">ভূমিকা</FieldLegend>
                <Controller
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <RadioGroup value={field.value} onValueChange={field.onChange} className="flex gap-6">
                      {(["student", "teacher"] as const).map((r) => (
                        <div key={r} className="flex items-center gap-2">
                          <RadioGroupItem id={`u-role-${r}`} value={r} />
                          <FieldLabel htmlFor={`u-role-${r}`} className="font-normal">
                            {r === "student" ? "শিক্ষার্থী" : "শিক্ষক"}
                          </FieldLabel>
                        </div>
                      ))}
                    </RadioGroup>
                  )}
                />
              </FieldSet>
            )}
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="u-name">নাম</FieldLabel>
              <Input id="u-name" autoComplete="off" aria-invalid={!!errors.name} {...form.register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.phone}>
                <FieldLabel htmlFor="u-phone">মোবাইল নম্বর</FieldLabel>
                <Input id="u-phone" inputMode="tel" placeholder="01XXXXXXXXX" className="num" aria-invalid={!!errors.phone} {...form.register("phone")} />
                <FieldError errors={[errors.phone]} />
              </Field>
              <Field data-invalid={!!errors.email}>
                <FieldLabel htmlFor="u-email">ইমেইল (ঐচ্ছিক)</FieldLabel>
                <Input id="u-email" type="email" inputMode="email" aria-invalid={!!errors.email} {...form.register("email")} />
                <FieldError errors={[errors.email]} />
              </Field>
            </div>
            <Field data-invalid={!!errors.institution}>
              <FieldLabel htmlFor="u-inst">প্রতিষ্ঠান</FieldLabel>
              <Input id="u-inst" aria-invalid={!!errors.institution} {...form.register("institution")} />
              <FieldError errors={[errors.institution]} />
            </Field>

            {isStudent ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldSet data-invalid={!!errors.level}>
                  <FieldLegend variant="label">স্তর</FieldLegend>
                  <Controller
                    control={form.control}
                    name="level"
                    render={({ field }) => (
                      <RadioGroup ref={field.ref} value={field.value ?? ""} onValueChange={field.onChange} className="flex gap-6" aria-invalid={!!errors.level}>
                        {(["ssc", "hsc"] as const).map((l) => (
                          <div key={l} className="flex items-center gap-2">
                            <RadioGroupItem id={`u-level-${l}`} value={l} />
                            <FieldLabel htmlFor={`u-level-${l}`} className="font-normal">
                              {l.toUpperCase()}
                            </FieldLabel>
                          </div>
                        ))}
                      </RadioGroup>
                    )}
                  />
                  <FieldError errors={[errors.level]} />
                </FieldSet>
                <Field data-invalid={!!errors.examYear}>
                  <FieldLabel htmlFor="u-year">পরীক্ষার বছর</FieldLabel>
                  <Controller
                    control={form.control}
                    name="examYear"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="u-year" ref={field.ref} className="w-full" aria-invalid={!!errors.examYear}>
                          <SelectValue placeholder="বেছে নাও" />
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
              </div>
            ) : (
              <FieldSet data-invalid={!!errors.subjectIds}>
                <FieldLegend variant="label">যে বিষয় পড়ান</FieldLegend>
                {(["ssc", "hsc"] as const).map((lv) => (
                  <div key={lv} className="space-y-2">
                    <p className="text-xs font-semibold text-ink-2">{lv.toUpperCase()}</p>
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {subjectsByLevel(lv).map((s) => (
                        <li key={s.id} className="flex items-center gap-2">
                          <Checkbox
                            id={`u-sub-${s.id}`}
                            checked={(v.subjectIds ?? []).includes(s.id)}
                            onCheckedChange={(on) =>
                              form.setValue("subjectIds", toggleIn(form.getValues("subjectIds"), s.id, on === true), { shouldValidate: form.formState.isSubmitted })
                            }
                          />
                          <FieldLabel htmlFor={`u-sub-${s.id}`} className="font-normal">
                            {s.name}
                          </FieldLabel>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <FieldError errors={[errors.subjectIds as { message?: string } | undefined]} />
              </FieldSet>
            )}

            <FieldSet>
              <FieldLegend variant="label">ব্যাচ</FieldLegend>
              {isStudent && !v.level ? (
                <p className="text-sm text-ink-2">আগে স্তর বেছে নাও।</p>
              ) : batchChoices.length === 0 ? (
                <p className="text-sm text-ink-2">এই স্তরে কোনো ব্যাচ নেই।</p>
              ) : (
                <ul className="flex flex-wrap gap-x-6 gap-y-2">
                  {batchChoices.map((b) => (
                    <li key={b.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`u-b-${b.id}`}
                        checked={(v.batchIds ?? []).includes(b.id)}
                        onCheckedChange={(on) => form.setValue("batchIds", toggleIn(form.getValues("batchIds"), b.id, on === true))}
                      />
                      <FieldLabel htmlFor={`u-b-${b.id}`} className="font-normal">
                        {b.name}
                      </FieldLabel>
                    </li>
                  ))}
                </ul>
              )}
            </FieldSet>
          </FieldGroup>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">বাতিল</Button>
          </DialogClose>
          <Button type="submit" form="user-form" variant="dark" disabled={isSubmitting}>
            {isSubmitting ? "সেভ হচ্ছে…" : user ? "আপডেট করো" : "যোগ করো"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function StatusPill({ blocked }: { blocked?: boolean }) {
  return blocked ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-danger-tint px-2.5 py-0.5 text-xs font-semibold text-danger">
      <Ban aria-hidden="true" className="size-3.5" /> ব্লক করা
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2.5 py-0.5 text-xs font-semibold text-success">
      <CircleCheck aria-hidden="true" className="size-3.5" /> সক্রিয়
    </span>
  )
}

/** Page 36: students and teachers. */
export function UsersManageView() {
  const qc = useQueryClient()
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [tab, setTab] = React.useState<RoleTab>(params.get("tab") === "teacher" ? "teacher" : "student")
  // ?q= comes from the top-bar search; a new one replaces what is typed here.
  const urlQ = params.get("q") ?? ""
  const [search, setSearch] = React.useState(urlQ)
  const [seenQ, setSeenQ] = React.useState(urlQ)
  const [batch, setBatch] = React.useState("all")
  const [page, setPage] = React.useState(0)
  const [dialog, setDialog] = React.useState<{ open: boolean; user: AdminUser | null; key: number }>({ open: params.get("new") === "1", user: null, key: 0 })
  const [confirm, setConfirm] = React.useState<{ kind: "block" | "reset"; user: AdminUser } | null>(null)

  if (urlQ !== seenQ) {
    setSeenQ(urlQ)
    setSearch(urlQ)
    setPage(0)
  }

  const q = useQuery({ queryKey: qk.admin.users, queryFn: api.admin.users })
  const batches = useQuery({ queryKey: qk.admin.batches, queryFn: api.admin.batches })

  const act = useMutation({
    mutationFn: async (c: { kind: "block" | "reset"; user: AdminUser }) =>
      c.kind === "reset" ? api.admin.resetPassword(c.user.id) : api.admin.setBlocked(c.user.id, !c.user.blocked),
    onSuccess: (_d, c) => {
      toast.success(c.kind === "reset" ? `${c.user.name}-এর নম্বরে পাসওয়ার্ড রিসেটের SMS পাঠানো হয়েছে` : c.user.blocked ? "আনব্লক করা হয়েছে" : "ব্লক করা হয়েছে")
      setConfirm(null)
      void qc.invalidateQueries({ queryKey: qk.admin.all })
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "কাজটি করা যায়নি"),
  })

  const openDialog = (user: AdminUser | null) => setDialog((d) => ({ open: true, user, key: d.key + 1 }))
  const closeDialog = (o: boolean) => {
    setDialog((d) => ({ ...d, open: o }))
    // Drop ?new=1 so a reload does not reopen the dialog.
    if (!o && params.get("new")) router.replace(pathname)
  }

  const all = q.data ?? []
  const needle = search.trim().toLowerCase()
  const matches = all
    .filter((u) => batch === "all" || u.batchIds.includes(batch))
    .filter((u) => !needle || [u.name, u.phone, u.email ?? "", u.institution ?? "", ...u.batchNames].some((s) => s.toLowerCase().includes(needle)))
  // Tab counts follow the search, so a match on the other tab is visible.
  const counts = { student: matches.filter((u) => u.role === "student").length, teacher: matches.filter((u) => u.role === "teacher").length }
  const list = matches.filter((u) => u.role === tab)
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const current = Math.min(page, pages - 1)
  const shown = list.slice(current * PAGE, current * PAGE + PAGE)

  const actions = (u: AdminUser) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={`${u.name}: আরও কাজ`}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem onSelect={() => openDialog(u)}>
          <Pencil aria-hidden="true" /> এডিট
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setConfirm({ kind: "reset", user: u })}>
          <KeyRound aria-hidden="true" /> পাসওয়ার্ড রিসেট
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant={u.blocked ? "default" : "destructive"} onSelect={() => setConfirm({ kind: "block", user: u })}>
          {u.blocked ? <CircleCheck aria-hidden="true" /> : <Ban aria-hidden="true" />} {u.blocked ? "আনব্লক" : "ব্লক"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <>
      <PageHeader
        title="ব্যবহারকারী"
        lead="শিক্ষার্থী ও শিক্ষকের অ্যাকাউন্ট, ব্যাচ আর অবস্থা।"
        actions={
          <Button variant="dark" onClick={() => openDialog(null)}>
            <UserPlus aria-hidden="true" /> নতুন ব্যবহারকারী
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SegTabs
          aria-label="ব্যবহারকারীর ধরন"
          items={[
            { value: "student", label: `শিক্ষার্থী (${toBnDigits(counts.student)})` },
            { value: "teacher", label: `শিক্ষক (${toBnDigits(counts.teacher)})` },
          ]}
          value={tab}
          onValueChange={(t) => {
            setTab(t)
            setPage(0)
          }}
        />
        <div className="relative min-w-0 flex-1 basis-56">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2" />
          <Input
            type="search"
            aria-label="নাম, মোবাইল বা ইমেইল দিয়ে খোঁজো"
            placeholder="নাম, মোবাইল বা ইমেইল…"
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
          />
        </div>
        <Select
          value={batch}
          onValueChange={(b) => {
            setBatch(b)
            setPage(0)
          }}
        >
          <SelectTrigger aria-label="ব্যাচ অনুযায়ী" className="w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব ব্যাচ</SelectItem>
            {batches.data?.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {q.isPending ? (
        <TableSkeleton rows={8} cols={5} />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => q.refetch()} />
        </div>
      ) : list.length === 0 ? (
        <div className="card-brand">
          <EmptyState title={needle || batch !== "all" ? "কাউকে পাওয়া যায়নি" : "এখনো কেউ নেই"} description={needle ? "অন্য নাম বা নম্বর দিয়ে খোঁজো।" : undefined} />
        </div>
      ) : (
        <>
          <p className="mb-2 text-sm text-ink-2" aria-live="polite">
            {toBnDigits(list.length)} জন
          </p>
          <div className="card-brand hidden overflow-hidden md:block">
            <Table>
              <caption className="sr-only">{tab === "student" ? "শিক্ষার্থীদের তালিকা" : "শিক্ষকদের তালিকা"}</caption>
              <TableHeader>
                <TableRow>
                  <TableHead>নাম</TableHead>
                  <TableHead>মোবাইল</TableHead>
                  <TableHead>{tab === "student" ? "স্তর · ব্যাচ" : "ব্যাচ"}</TableHead>
                  <TableHead>অবস্থা</TableHead>
                  <TableHead>
                    <span className="sr-only">কাজ</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((u) => (
                  <TableRow key={u.id} className={cn(u.blocked && "bg-al-0")}>
                    <TableCell>
                      <span className="flex items-center gap-3">
                        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-al-2 font-heading text-sm font-bold">
                          {initials(u.name)}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-heading font-semibold">{u.name}</span>
                          <span className="block truncate text-xs text-ink-2">{u.institution ?? "—"}</span>
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="num text-sm">{u.phone}</TableCell>
                    <TableCell className="max-w-64 text-sm whitespace-normal">
                      {u.role === "student" && u.level ? `${u.level.toUpperCase()} · ` : ""}
                      {u.batchNames.length ? u.batchNames.join(", ") : <span className="text-ink-2">কোনো ব্যাচে নেই</span>}
                    </TableCell>
                    <TableCell>
                      <StatusPill blocked={u.blocked} />
                    </TableCell>
                    <TableCell className="text-right">{actions(u)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {shown.map((u) => (
              <li key={u.id} className="card-brand flex items-start gap-3 p-4">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-al-2 font-heading text-sm font-bold">
                  {initials(u.name)}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-heading font-semibold">{u.name}</p>
                  <p className="num text-sm text-ink-2">{u.phone}</p>
                  <p className="text-sm text-ink-2">{u.batchNames.join(", ") || "কোনো ব্যাচে নেই"}</p>
                  <StatusPill blocked={u.blocked} />
                </div>
                {actions(u)}
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label="পৃষ্ঠা" className="mt-4 flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
                আগের
              </Button>
              <span className="num text-sm">
                {toBnDigits(current + 1)} / {toBnDigits(pages)}
              </span>
              <Button variant="outline" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
                পরের
              </Button>
            </nav>
          )}
        </>
      )}

      <UserDialog key={dialog.key} user={dialog.user} defaultRole={tab} open={dialog.open} onOpenChange={closeDialog} />

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirm?.kind === "reset" ? "পাসওয়ার্ড রিসেট করবে?" : confirm?.user.blocked ? "আনব্লক করবে?" : "ব্লক করবে?"}
            </DialogTitle>
            <DialogDescription>
              {confirm?.kind === "reset"
                ? `${confirm.user.name}-এর মোবাইলে নতুন পাসওয়ার্ড সেট করার লিংক SMS-এ যাবে। পুরনো পাসওয়ার্ড আর কাজ করবে না।`
                : confirm?.user.blocked
                  ? `${confirm.user.name} আবার লগইন করতে পারবে।`
                  : `${confirm?.user.name} আর লগইন করতে পারবে না। তার আগের ফলাফল থেকে যাবে। পরে আনব্লক করা যাবে।`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">বাতিল</Button>
            </DialogClose>
            <Button
              variant={confirm?.kind === "block" && !confirm.user.blocked ? "destructive" : "dark"}
              disabled={act.isPending}
              onClick={() => confirm && act.mutate(confirm)}
            >
              {act.isPending ? "হচ্ছে…" : confirm?.kind === "reset" ? "রিসেট লিংক পাঠাও" : confirm?.user.blocked ? "আনব্লক করো" : "ব্লক করো"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
