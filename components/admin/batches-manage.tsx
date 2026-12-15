"use client"

import * as React from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pencil, Plus, Search, Trash2, UsersRound } from "lucide-react"
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { PageHeader } from "@/components/layout/page-header"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import type { AdminUser, BatchWithPeople } from "@/types/admin"

const schema = z.object({
  name: z.string().trim().min(3, "ব্যাচের নাম লেখো"),
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{3,12}$/, "৩–১২ অক্ষরের কোড, শুধু ইংরেজি অক্ষর ও সংখ্যা"),
  level: z.enum(["ssc", "hsc"], { error: "স্তর বেছে নাও" }),
})
type FormIn = z.input<typeof schema>

function BatchDialog({ batch, open, onOpenChange }: { batch: BatchWithPeople | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient()
  const form = useForm<FormIn>({
    resolver: zodResolver(schema),
    defaultValues: { name: batch?.name ?? "", code: batch?.code ?? "", level: batch?.level },
  })
  const { errors, isSubmitting } = form.formState
  const submit = form.handleSubmit(async (v) => {
    try {
      await api.admin.saveBatch({ name: v.name, code: v.code, level: v.level }, batch?.id)
      void qc.invalidateQueries({ queryKey: qk.admin.all })
      toast.success(batch ? "ব্যাচ আপডেট হয়েছে" : "ব্যাচ তৈরি হয়েছে")
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "সেভ করা যায়নি")
    }
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{batch ? "ব্যাচ এডিট" : "নতুন ব্যাচ"}</DialogTitle>
          <DialogDescription>শিক্ষার্থীরা রেজিস্ট্রেশনের সময় ব্যাচ কোড দিয়ে নিজের ব্যাচে যোগ দিতে পারে।</DialogDescription>
        </DialogHeader>
        <form id="batch-form" noValidate onSubmit={submit}>
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="bt-name">ব্যাচের নাম</FieldLabel>
              <Input id="bt-name" placeholder="যেমন: SSC ২০২৭ — ব্যাচ খ" aria-invalid={!!errors.name} {...form.register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.code}>
              <FieldLabel htmlFor="bt-code">ব্যাচ কোড</FieldLabel>
              <Input id="bt-code" placeholder="SSC27B" className="num uppercase" autoCapitalize="characters" aria-invalid={!!errors.code} {...form.register("code")} />
              <FieldDescription>শিক্ষার্থীদের দেওয়া হবে। বড় হাতের অক্ষরে সেভ হবে।</FieldDescription>
              <FieldError errors={[errors.code]} />
            </Field>
            <FieldSet data-invalid={!!errors.level}>
              <FieldLegend variant="label">স্তর</FieldLegend>
              <Controller
                control={form.control}
                name="level"
                render={({ field }) => (
                  <RadioGroup ref={field.ref} value={field.value ?? ""} onValueChange={field.onChange} className="flex gap-6">
                    {(["ssc", "hsc"] as const).map((l) => (
                      <div key={l} className="flex items-center gap-2">
                        <RadioGroupItem id={`bt-level-${l}`} value={l} />
                        <FieldLabel htmlFor={`bt-level-${l}`} className="font-normal">
                          {l.toUpperCase()}
                        </FieldLabel>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              />
              <FieldError errors={[errors.level]} />
            </FieldSet>
          </FieldGroup>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">বাতিল</Button>
          </DialogClose>
          <Button type="submit" form="batch-form" variant="dark" disabled={isSubmitting}>
            {isSubmitting ? "সেভ হচ্ছে…" : batch ? "আপডেট করো" : "তৈরি করো"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** One side of the transfer list: searchable, with checkboxes. */
function PickList({
  id,
  title,
  people,
  checked,
  onToggle,
  onToggleAll,
  batchName,
}: {
  id: string
  title: string
  people: AdminUser[]
  checked: Set<string>
  onToggle: (id: string, on: boolean) => void
  onToggleAll: (ids: string[], on: boolean) => void
  batchName: (id: string) => string
}) {
  const [q, setQ] = React.useState("")
  const shown = people.filter((p) => !q.trim() || p.name.includes(q.trim()) || p.phone.includes(q.trim()))
  const allOn = shown.length > 0 && shown.every((p) => checked.has(p.id))
  return (
    <section aria-labelledby={`${id}-t`} className="flex min-w-0 flex-col rounded-card border border-al-2 bg-surface">
      <div className="space-y-2 border-b border-al-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 id={`${id}-t`} className="font-heading font-bold">
            {title} <span className="num text-sm font-semibold text-ink-2">({toBnDigits(people.length)})</span>
          </h3>
          <label className="flex items-center gap-2 text-xs text-ink-2">
            <Checkbox checked={allOn} disabled={!shown.length} onCheckedChange={(on) => onToggleAll(shown.map((p) => p.id), on === true)} aria-label={`${title}: দেখানো সবাইকে বাছো`} />
            সবাই
          </label>
        </div>
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2" />
          <Input type="search" aria-label={`${title}: খোঁজো`} placeholder="নাম বা নম্বর…" className="h-10 pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <ul className="max-h-72 min-h-40 flex-1 overflow-y-auto p-1.5">
        {shown.length === 0 ? (
          <li className="p-4 text-center text-sm text-ink-2">কেউ নেই</li>
        ) : (
          shown.map((p) => (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-btn px-2 py-2 hover:bg-al-0 has-[[data-state=checked]]:bg-orange-tint">
                <Checkbox checked={checked.has(p.id)} onCheckedChange={(on) => onToggle(p.id, on === true)} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{p.name}</span>
                  {p.batchIds.length > 0 && <span className="block truncate text-xs text-ink-2">{p.batchIds.map(batchName).join(", ")}</span>}
                </span>
              </label>
            </li>
          ))
        )}
      </ul>
    </section>
  )
}

function EnrollmentSheet({ batch, onClose }: { batch: BatchWithPeople; onClose: () => void }) {
  const qc = useQueryClient()
  const users = useQuery({ queryKey: qk.admin.users, queryFn: api.admin.users })
  const batches = useQuery({ queryKey: qk.admin.batches, queryFn: api.admin.batches })
  const [teacherIds, setTeacherIds] = React.useState<string[]>(batch.teacherIds)
  const [studentIds, setStudentIds] = React.useState<string[]>(batch.studentIds)
  const [pickOut, setPickOut] = React.useState<Set<string>>(new Set())
  const [pickIn, setPickIn] = React.useState<Set<string>>(new Set())
  const save = useMutation({
    mutationFn: () => api.admin.setEnrollment(batch.id, teacherIds, studentIds),
    onSuccess: () => {
      toast.success("ভর্তি আপডেট হয়েছে")
      void qc.invalidateQueries({ queryKey: qk.admin.all })
      onClose()
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "সেভ করা যায়নি"),
  })

  const all = users.data ?? []
  const teachers = all.filter((u) => u.role === "teacher")
  const levelStudents = all.filter((u) => u.role === "student" && u.level === batch.level)
  const inside = levelStudents.filter((u) => studentIds.includes(u.id))
  const outside = levelStudents.filter((u) => !studentIds.includes(u.id))
  const batchName = (id: string) => batches.data?.find((b) => b.id === id)?.name ?? ""
  const toggleSet = (set: Set<string>, ids: string[], on: boolean) => {
    const next = new Set(set)
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
    return next
  }
  const changed =
    teacherIds.length !== batch.teacherIds.length ||
    teacherIds.some((t) => !batch.teacherIds.includes(t)) ||
    studentIds.length !== batch.studentIds.length ||
    studentIds.some((s) => !batch.studentIds.includes(s))

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-3xl">
        <SheetHeader className="border-b border-al-2">
          <SheetTitle>{batch.name}: ভর্তি</SheetTitle>
          <SheetDescription>শিক্ষক বেছে নাও আর {batch.level.toUpperCase()} শিক্ষার্থীদের এই ব্যাচে আনো বা সরাও।</SheetDescription>
        </SheetHeader>
        {users.isPending ? (
          <div className="p-4">
            <CardGridSkeleton count={2} />
          </div>
        ) : users.isError ? (
          <ErrorState onRetry={() => users.refetch()} />
        ) : (
          <div className="space-y-6 p-4">
            <fieldset className="space-y-2">
              <legend className="font-heading font-bold">শিক্ষক</legend>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {teachers.map((t) => (
                  <li key={t.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`en-t-${t.id}`}
                      checked={teacherIds.includes(t.id)}
                      onCheckedChange={(on) => setTeacherIds((cur) => (on === true ? [...cur.filter((x) => x !== t.id), t.id] : cur.filter((x) => x !== t.id)))}
                    />
                    <label htmlFor={`en-t-${t.id}`} className="text-sm">
                      {t.name}
                      {t.blocked && <span className="ml-1 text-xs text-danger">(ব্লক করা)</span>}
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>

            <div className="space-y-2">
              <h3 className="font-heading font-bold">শিক্ষার্থী</h3>
              <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
                <PickList
                  id="en-out"
                  title="ব্যাচের বাইরে"
                  people={outside}
                  checked={pickOut}
                  onToggle={(id, on) => setPickOut((s) => toggleSet(s, [id], on))}
                  onToggleAll={(ids, on) => setPickOut((s) => toggleSet(s, ids, on))}
                  batchName={batchName}
                />
                <div className="flex items-center justify-center gap-2 md:flex-col">
                  <Button
                    type="button"
                    variant="dark"
                    size="sm"
                    disabled={!outside.some((u) => pickOut.has(u.id))}
                    onClick={() => {
                      setStudentIds((cur) => [...cur, ...outside.filter((u) => pickOut.has(u.id)).map((u) => u.id)])
                      setPickOut(new Set())
                    }}
                  >
                    <span className="md:hidden">
                      <ArrowDown aria-hidden="true" />
                    </span>
                    যোগ করো
                    <span className="hidden md:inline">
                      <ArrowRight aria-hidden="true" />
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!inside.some((u) => pickIn.has(u.id))}
                    onClick={() => {
                      setStudentIds((cur) => cur.filter((id) => !pickIn.has(id)))
                      setPickIn(new Set())
                    }}
                  >
                    <span className="md:hidden">
                      <ArrowUp aria-hidden="true" />
                    </span>
                    <span className="hidden md:inline">
                      <ArrowLeft aria-hidden="true" />
                    </span>
                    সরাও
                  </Button>
                </div>
                <PickList
                  id="en-in"
                  title="এই ব্যাচে"
                  people={inside}
                  checked={pickIn}
                  onToggle={(id, on) => setPickIn((s) => toggleSet(s, [id], on))}
                  onToggleAll={(ids, on) => setPickIn((s) => toggleSet(s, ids, on))}
                  batchName={batchName}
                />
              </div>
            </div>
          </div>
        )}
        <SheetFooter className="sticky bottom-0 flex-row justify-end gap-2 border-t border-al-2 bg-surface">
          <Button variant="outline" onClick={onClose}>
            বাতিল
          </Button>
          <Button variant="dark" disabled={!changed || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? "সেভ হচ্ছে…" : "সেভ করো"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

/** Page 37: batches and enrollments. */
export function BatchesManageView() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: qk.admin.batches, queryFn: api.admin.batches })
  const [dialog, setDialog] = React.useState<{ open: boolean; batch: BatchWithPeople | null; key: number }>({ open: false, batch: null, key: 0 })
  const [enroll, setEnroll] = React.useState<BatchWithPeople | null>(null)
  const [confirm, setConfirm] = React.useState<BatchWithPeople | null>(null)
  const remove = useMutation({
    mutationFn: (id: string) => api.admin.deleteBatch(id),
    onSuccess: () => {
      toast.success("ব্যাচ মুছে ফেলা হয়েছে")
      setConfirm(null)
      void qc.invalidateQueries({ queryKey: qk.admin.all })
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "মুছে ফেলা যায়নি"),
  })
  const open = (batch: BatchWithPeople | null) => setDialog((d) => ({ open: true, batch, key: d.key + 1 }))

  return (
    <>
      <PageHeader
        title="ব্যাচ ও ভর্তি"
        lead="ব্যাচ তৈরি করো, শিক্ষক বসাও, শিক্ষার্থী ভর্তি করো।"
        actions={
          <Button variant="dark" onClick={() => open(null)}>
            <Plus aria-hidden="true" /> নতুন ব্যাচ
          </Button>
        }
      />
      {q.isPending ? (
        <CardGridSkeleton count={3} />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => q.refetch()} />
        </div>
      ) : q.data.length === 0 ? (
        <div className="card-brand">
          <EmptyState title="এখনো কোনো ব্যাচ নেই" action={<Button onClick={() => open(null)}>প্রথম ব্যাচ তৈরি করো</Button>} />
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {q.data.map((b) => (
            <li key={b.id} className="card-brand flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-heading text-lg font-bold">{b.name}</p>
                  <p className="text-sm text-ink-2">
                    কোড <span className="num font-semibold text-ink">{b.code}</span> · {b.level.toUpperCase()}
                  </p>
                </div>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-al-0">
                  <UsersRound aria-hidden="true" className="size-5" />
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-ink-2">শিক্ষার্থী</dt>
                  <dd className="num text-2xl font-extrabold">{toBnDigits(b.studentIds.length)}</dd>
                </div>
                <div>
                  <dt className="text-ink-2">শিক্ষক</dt>
                  <dd className="num text-2xl font-extrabold">{toBnDigits(b.teacherIds.length)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="sr-only">শিক্ষকের নাম</dt>
                  <dd className="text-ink-2">{b.teacherNames.join(", ") || "কোনো শিক্ষক নেই"}</dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-2">
                <Button size="sm" variant="dark" onClick={() => setEnroll(b)}>
                  <UsersRound aria-hidden="true" /> ভর্তি সামলাও
                </Button>
                <Button size="sm" variant="outline" onClick={() => open(b)}>
                  <Pencil aria-hidden="true" /> এডিট
                </Button>
                <Button size="sm" variant="ghost" aria-label={`${b.name}: মুছে ফেলো`} onClick={() => setConfirm(b)}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <BatchDialog key={dialog.key} batch={dialog.batch} open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} />
      {enroll && <EnrollmentSheet key={enroll.id} batch={enroll} onClose={() => setEnroll(null)} />}

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ব্যাচ মুছে ফেলবে?</DialogTitle>
            <DialogDescription>
              “{confirm?.name}” মুছে যাবে। শিক্ষার্থী থাকলে বা এই ব্যাচের পরীক্ষা থাকলে মুছে ফেলা যাবে না। এটা ফেরানো যাবে না।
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
