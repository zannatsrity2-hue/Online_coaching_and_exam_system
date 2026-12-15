"use client"

import * as React from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { CalendarClock, Megaphone, Send, Trash2, UsersRound } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton, SegTabs, useNow } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useAuth } from "@/components/providers"
import { PageHeader } from "@/components/layout/page-header"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDateTime, fromDhakaInput, toBnDigits } from "@/lib/bn"
import type { Notice } from "@/types/admin"
import type { Batch } from "@/types/user"

const schema = z
  .object({
    title: z.string().trim().min(3, "শিরোনাম লেখো").max(100, "১০০ অক্ষরের মধ্যে"),
    body: z.string().trim().min(5, "নোটিশের লেখা দাও").max(1000, "১০০০ অক্ষরের মধ্যে"),
    audience: z.enum(["all", "batches"]),
    batchIds: z.array(z.string()),
    when: z.enum(["now", "later"]),
    sendAt: z.string(),
  })
  .refine((v) => v.audience !== "batches" || v.batchIds.length > 0, { path: ["batchIds"], message: "অন্তত একটি ব্যাচ বেছে নাও", when: () => true })
  .refine((v) => v.when !== "later" || !!v.sendAt, { path: ["sendAt"], message: "পাঠানোর সময় দাও", when: () => true })
  .refine((v) => v.when !== "later" || !v.sendAt || new Date(fromDhakaInput(v.sendAt)).getTime() > Date.now(), {
    path: ["sendAt"],
    message: "ভবিষ্যতের কোনো সময় দাও",
    when: () => true,
  })
type FormIn = z.input<typeof schema>

function audienceText(n: Notice, batches: Batch[]) {
  if (n.audience.kind === "all") return "সবাই"
  return n.audience.batchIds.map((id) => batches.find((b) => b.id === id)?.name ?? "মুছে ফেলা ব্যাচ").join(", ")
}

/** Page 39: compose and list notices. Admins reach everyone; teachers only their own batches. */
export function NoticesView() {
  const qc = useQueryClient()
  const { user } = useAuth()
  const isAdmin = user?.role === "admin"
  const now = useNow()
  const [tab, setTab] = React.useState<"sent" | "scheduled">("sent")
  const [confirm, setConfirm] = React.useState<Notice | null>(null)

  const notices = useQuery({ queryKey: qk.notices, queryFn: api.notices.list })
  const batches = useQuery({
    queryKey: isAdmin ? qk.admin.batches : qk.myBatches,
    queryFn: (): Promise<Batch[]> => (isAdmin ? api.admin.batches() : api.batches.mine()),
    enabled: !!user,
  })

  const form = useForm<FormIn>({
    resolver: zodResolver(schema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { title: "", body: "", audience: isAdmin ? "all" : "batches", batchIds: [], when: "now", sendAt: "" },
  })
  const { errors, isSubmitting } = form.formState
  const v = useWatch({ control: form.control })

  const submit = form.handleSubmit(async (val) => {
    try {
      const n = await api.notices.create({
        title: val.title,
        body: val.body,
        audience: val.audience === "all" ? { kind: "all" } : { kind: "batches", batchIds: val.batchIds },
        sendAt: val.when === "later" ? fromDhakaInput(val.sendAt) : undefined,
      })
      toast.success(val.when === "later" ? `নোটিশ নির্ধারিত হয়েছে: ${formatBnDateTime(n.sendAt)}` : "নোটিশ পাঠানো হয়েছে")
      form.reset({ title: "", body: "", audience: isAdmin ? "all" : "batches", batchIds: [], when: "now", sendAt: "" })
      setTab(val.when === "later" ? "scheduled" : "sent")
      void qc.invalidateQueries({ queryKey: qk.notices })
      void qc.invalidateQueries({ queryKey: qk.notifications })
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "পাঠানো যায়নি")
    }
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.notices.remove(id),
    onSuccess: () => {
      toast.success("নোটিশ মুছে ফেলা হয়েছে")
      setConfirm(null)
      void qc.invalidateQueries({ queryKey: qk.notices })
      void qc.invalidateQueries({ queryKey: qk.notifications })
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "মুছে ফেলা যায়নি"),
  })

  const all = notices.data ?? []
  const isScheduled = (n: Notice) => now !== null && new Date(n.sendAt).getTime() > now
  const sent = all.filter((n) => !isScheduled(n))
  const scheduled = all.filter(isScheduled)
  const list = tab === "sent" ? sent : scheduled

  return (
    <>
      <PageHeader title="নোটিশ" lead={isAdmin ? "সব শিক্ষার্থী বা নির্দিষ্ট ব্যাচকে জানাও। নোটিফিকেশনে পৌঁছে যাবে।" : "তোমার ব্যাচের শিক্ষার্থীদের জানাও। নোটিফিকেশনে পৌঁছে যাবে।"} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section aria-labelledby="nt-compose" className="card-brand h-fit space-y-4 p-5">
          <h2 id="nt-compose" className="text-h3">
            নতুন নোটিশ
          </h2>
          <form id="notice-form" noValidate onSubmit={submit}>
            <FieldGroup>
              <Field data-invalid={!!errors.title}>
                <FieldLabel htmlFor="nt-title">শিরোনাম</FieldLabel>
                <Input id="nt-title" aria-invalid={!!errors.title} {...form.register("title")} />
                <FieldError errors={[errors.title]} />
              </Field>
              <Field data-invalid={!!errors.body}>
                <FieldLabel htmlFor="nt-body">লেখা</FieldLabel>
                <Textarea id="nt-body" rows={5} aria-invalid={!!errors.body} {...form.register("body")} />
                <FieldDescription className="num text-right">{toBnDigits((v.body ?? "").length)}/১০০০</FieldDescription>
                <FieldError errors={[errors.body]} />
              </Field>
              <FieldSet>
                <FieldLegend variant="label">কাকে পাঠাবে</FieldLegend>
                {isAdmin && (
                  <Controller
                    control={form.control}
                    name="audience"
                    render={({ field }) => (
                      <RadioGroup value={field.value} onValueChange={field.onChange} className="flex flex-wrap gap-x-6 gap-y-2">
                        <div className="flex items-center gap-2">
                          <RadioGroupItem id="nt-aud-all" value="all" />
                          <FieldLabel htmlFor="nt-aud-all" className="font-normal">
                            সবাই
                          </FieldLabel>
                        </div>
                        <div className="flex items-center gap-2">
                          <RadioGroupItem id="nt-aud-b" value="batches" />
                          <FieldLabel htmlFor="nt-aud-b" className="font-normal">
                            নির্দিষ্ট ব্যাচ
                          </FieldLabel>
                        </div>
                      </RadioGroup>
                    )}
                  />
                )}
                {v.audience === "batches" &&
                  (batches.isPending ? (
                    <p className="text-sm text-ink-2">ব্যাচ আসছে…</p>
                  ) : (batches.data ?? []).length === 0 ? (
                    <p className="text-sm text-ink-2">তোমার কোনো ব্যাচ নেই।</p>
                  ) : (
                    <ul className="flex flex-wrap gap-x-6 gap-y-2">
                      {batches.data?.map((b) => (
                        <li key={b.id} className="flex items-center gap-2">
                          <Checkbox
                            id={`nt-b-${b.id}`}
                            checked={(v.batchIds ?? []).includes(b.id)}
                            onCheckedChange={(on) => {
                              const cur = form.getValues("batchIds").filter((x) => x !== b.id)
                              form.setValue("batchIds", on === true ? [...cur, b.id] : cur, { shouldValidate: form.formState.isSubmitted })
                            }}
                          />
                          <FieldLabel htmlFor={`nt-b-${b.id}`} className="font-normal">
                            {b.name}
                          </FieldLabel>
                        </li>
                      ))}
                    </ul>
                  ))}
                <FieldError errors={[errors.batchIds as { message?: string } | undefined]} />
              </FieldSet>
              <FieldSet>
                <FieldLegend variant="label">কখন</FieldLegend>
                <Controller
                  control={form.control}
                  name="when"
                  render={({ field }) => (
                    <RadioGroup value={field.value} onValueChange={field.onChange} className="flex flex-wrap gap-x-6 gap-y-2">
                      <div className="flex items-center gap-2">
                        <RadioGroupItem id="nt-now" value="now" />
                        <FieldLabel htmlFor="nt-now" className="font-normal">
                          এখনই
                        </FieldLabel>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem id="nt-later" value="later" />
                        <FieldLabel htmlFor="nt-later" className="font-normal">
                          পরে, নির্দিষ্ট সময়ে
                        </FieldLabel>
                      </div>
                    </RadioGroup>
                  )}
                />
                {v.when === "later" && (
                  <Field data-invalid={!!errors.sendAt}>
                    <FieldLabel htmlFor="nt-at">পাঠানোর সময় (বাংলাদেশ সময়)</FieldLabel>
                    <Input id="nt-at" type="datetime-local" aria-invalid={!!errors.sendAt} {...form.register("sendAt")} />
                    <FieldError errors={[errors.sendAt]} />
                  </Field>
                )}
              </FieldSet>
            </FieldGroup>
          </form>
          <Button type="submit" form="notice-form" variant="dark" className="w-full sm:w-auto" disabled={isSubmitting}>
            {v.when === "later" ? <CalendarClock aria-hidden="true" /> : <Send aria-hidden="true" />}
            {isSubmitting ? "হচ্ছে…" : v.when === "later" ? "নির্ধারণ করো" : "পাঠাও"}
          </Button>
        </section>

        <section aria-labelledby="nt-list" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="nt-list" className="text-h3">
              নোটিশের তালিকা
            </h2>
            <SegTabs
              aria-label="নোটিশের অবস্থা"
              size="sm"
              items={[
                { value: "sent", label: `পাঠানো (${toBnDigits(sent.length)})` },
                { value: "scheduled", label: `নির্ধারিত (${toBnDigits(scheduled.length)})` },
              ]}
              value={tab}
              onValueChange={setTab}
            />
          </div>
          {notices.isPending ? (
            <ListSkeleton rows={3} />
          ) : notices.isError ? (
            <div className="card-brand">
              <ErrorState onRetry={() => notices.refetch()} />
            </div>
          ) : list.length === 0 ? (
            <div className="card-brand">
              <EmptyState compact title={tab === "sent" ? "এখনো কোনো নোটিশ পাঠানো হয়নি" : "কোনো নোটিশ নির্ধারিত নেই"} />
            </div>
          ) : (
            <ul className="space-y-3">
              {list.map((n) => (
                <li key={n.id} className="card-brand space-y-2 p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-al-0">
                      <Megaphone aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-heading font-bold">{n.title}</p>
                      <p className="text-xs text-ink-2">
                        {n.authorName} · {isScheduled(n) ? "যাবে " : ""}
                        {formatBnDateTime(n.sendAt)}
                      </p>
                    </div>
                    {(isAdmin || n.authorId === user?.id) && (
                      <Button size="icon" variant="ghost" className="size-9" aria-label={`${n.title}: মুছে ফেলো`} onClick={() => setConfirm(n)}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                  <p className="text-sm whitespace-pre-line text-ink-2">{n.body}</p>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
                    <UsersRound aria-hidden="true" className="size-3.5" /> {audienceText(n, batches.data ?? [])}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>নোটিশ মুছে ফেলবে?</DialogTitle>
            <DialogDescription>“{confirm?.title}” তালিকা আর শিক্ষার্থীদের নোটিফিকেশন থেকে সরে যাবে। এটা ফেরানো যাবে না।</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">বাতিল</Button>
            </DialogClose>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => confirm && remove.mutate(confirm.id)}>
              মুছে ফেলো
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
