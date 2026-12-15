"use client"

import * as React from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Pencil, Play, Plus, Trash2 } from "lucide-react"
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { PageHeader } from "@/components/layout/page-header"
import { useSyllabusTree } from "./question-bank"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDuration, toBnDigits } from "@/lib/bn"
import { parseYoutubeId, type Video } from "@/types/video"

const schema = z.object({
  youtubeUrl: z.string().trim().refine((v) => !!parseYoutubeId(v), "সঠিক YouTube লিংক দাও (যেমন https://youtu.be/...)"),
  title: z.string().trim().min(3, "শিরোনাম লেখো"),
  subjectId: z.string().min(1, "বিষয় বেছে নাও"),
  chapterId: z.string().min(1, "অধ্যায় বেছে নাও"),
  batchIds: z.array(z.string()).min(1, "অন্তত একটি ব্যাচ বেছে নাও"),
  durationMin: z.string().regex(/^\d+$/, "মিনিট সংখ্যায় লেখো").refine((v) => Number(v) >= 1 && Number(v) <= 600, "১–৬০০ মিনিট"),
  notes: z.string().max(2000, "২০০০ অক্ষরের মধ্যে"),
})
type FormIn = z.input<typeof schema>

function VideoDialog({ video, open, onOpenChange }: { video: Video | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient()
  const tree = useSyllabusTree()
  const batches = useQuery({ queryKey: qk.myBatches, queryFn: api.batches.mine })
  const form = useForm<FormIn>({
    resolver: zodResolver(schema),
    defaultValues: {
      youtubeUrl: video?.youtubeId ? `https://youtu.be/${video.youtubeId}` : "",
      title: video?.title ?? "",
      subjectId: video?.subjectId ?? "",
      chapterId: video?.chapterId ?? "",
      batchIds: video?.batchIds ?? [],
      durationMin: video ? String(Math.round(video.durationSec / 60)) : "",
      notes: video?.notes ?? "",
    },
  })
  const { errors, isSubmitting } = form.formState
  const v = useWatch({ control: form.control })
  const ytId = parseYoutubeId(v.youtubeUrl ?? "")
  const chapters = (tree.data?.chapters ?? []).filter((c) => c.subjectId === v.subjectId)

  const submit = form.handleSubmit(async (values) => {
    try {
      await api.teacher.saveVideo({ ...values, durationMin: Number(values.durationMin) }, video?.id)
      void qc.invalidateQueries({ queryKey: qk.teacher.videos })
      void qc.invalidateQueries({ queryKey: qk.videos.all })
      toast.success(video ? "ভিডিও আপডেট হয়েছে" : "ভিডিও যোগ হয়েছে")
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "সেভ করা যায়নি")
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{video ? "ভিডিও এডিট" : "নতুন ভিডিও ক্লাস"}</DialogTitle>
          <DialogDescription>YouTube-এ unlisted করে আপলোড করা ভিডিওর লিংক দাও।</DialogDescription>
        </DialogHeader>
        <form id="video-form" noValidate onSubmit={submit}>
          <FieldGroup>
            <Field data-invalid={!!errors.youtubeUrl}>
              <FieldLabel htmlFor="v-url">YouTube লিংক</FieldLabel>
              <Input id="v-url" inputMode="url" placeholder="https://youtu.be/xxxxxxxxxxx" aria-invalid={!!errors.youtubeUrl} {...form.register("youtubeUrl")} />
              <FieldError errors={[errors.youtubeUrl]} />
              {ytId && (
                <div className="mt-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${ytId}/mqdefault.jpg`} alt="ভিডিওর থাম্বনেইল" className="aspect-video w-48 rounded-btn bg-al-2 object-cover" />
                </div>
              )}
            </Field>
            <Field data-invalid={!!errors.title}>
              <FieldLabel htmlFor="v-title">শিরোনাম</FieldLabel>
              <Input id="v-title" aria-invalid={!!errors.title} {...form.register("title")} />
              <FieldError errors={[errors.title]} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field data-invalid={!!errors.subjectId}>
                <FieldLabel htmlFor="v-subject">বিষয়</FieldLabel>
                <Controller
                  control={form.control}
                  name="subjectId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val)
                        form.setValue("chapterId", "")
                      }}
                    >
                      <SelectTrigger id="v-subject" ref={field.ref} className="w-full" aria-invalid={!!errors.subjectId}>
                        <SelectValue placeholder="বেছে নাও" />
                      </SelectTrigger>
                      <SelectContent>
                        {tree.data?.subjects.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} ({s.level.toUpperCase()})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.subjectId]} />
              </Field>
              <Field data-invalid={!!errors.chapterId}>
                <FieldLabel htmlFor="v-chapter">অধ্যায়</FieldLabel>
                <Controller
                  control={form.control}
                  name="chapterId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={!v.subjectId}>
                      <SelectTrigger id="v-chapter" ref={field.ref} className="w-full" aria-invalid={!!errors.chapterId}>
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
              <Field data-invalid={!!errors.durationMin}>
                <FieldLabel htmlFor="v-dur">দৈর্ঘ্য (মিনিট)</FieldLabel>
                <Input id="v-dur" inputMode="numeric" className="num" aria-invalid={!!errors.durationMin} {...form.register("durationMin")} />
                <FieldError errors={[errors.durationMin]} />
              </Field>
            </div>
            <FieldSet data-invalid={!!errors.batchIds}>
              <FieldLegend variant="label">কোন ব্যাচ দেখবে</FieldLegend>
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {batches.data?.map((b) => (
                  <li key={b.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`v-b-${b.id}`}
                      checked={(v.batchIds ?? []).includes(b.id)}
                      onCheckedChange={(on) =>
                        {
                        const cur = form.getValues("batchIds").filter((x) => x !== b.id)
                        form.setValue("batchIds", on === true ? [...cur, b.id] : cur, { shouldValidate: form.formState.isSubmitted })
                      }
                      }
                    />
                    <FieldLabel htmlFor={`v-b-${b.id}`} className="font-normal">
                      {b.name}
                    </FieldLabel>
                  </li>
                ))}
              </ul>
              <FieldError errors={[errors.batchIds]} />
            </FieldSet>
            <Field data-invalid={!!errors.notes}>
              <FieldLabel htmlFor="v-notes">নোট (ঐচ্ছিক)</FieldLabel>
              <Textarea id="v-notes" rows={4} aria-invalid={!!errors.notes} {...form.register("notes")} />
              <FieldDescription>ক্লাসের মূল বিষয়, সূত্র, বাড়ির কাজ।</FieldDescription>
              <FieldError errors={[errors.notes]} />
            </Field>
          </FieldGroup>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">বাতিল</Button>
          </DialogClose>
          <Button type="submit" form="video-form" variant="dark" disabled={isSubmitting}>
            {isSubmitting ? "সেভ হচ্ছে…" : video ? "আপডেট করো" : "যোগ করো"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Page 34: manage video classes. */
export function VideosManageView() {
  const qc = useQueryClient()
  const tree = useSyllabusTree()
  const q = useQuery({ queryKey: qk.teacher.videos, queryFn: api.teacher.videos })
  const [editing, setEditing] = React.useState<Video | null>(null)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [dialogKey, setDialogKey] = React.useState(0)
  const [confirm, setConfirm] = React.useState<Video | null>(null)
  const remove = useMutation({
    mutationFn: (id: string) => api.teacher.deleteVideo(id),
    onSuccess: () => {
      toast.success("ভিডিও মুছে ফেলা হয়েছে")
      setConfirm(null)
      void qc.invalidateQueries({ queryKey: qk.teacher.videos })
      void qc.invalidateQueries({ queryKey: qk.videos.all })
    },
    onError: () => toast.error("মুছে ফেলা যায়নি"),
  })
  const open = (v: Video | null) => {
    setEditing(v)
    setDialogKey((k) => k + 1)
    setDialogOpen(true)
  }
  const chapterName = (id: string) => tree.data?.chapters.find((c) => c.id === id)?.name ?? ""

  return (
    <>
      <PageHeader
        title="ভিডিও ক্লাস"
        lead="অধ্যায় ধরে সাজানো ক্লাস। শিক্ষার্থীরা ক্লাসের পাশেই সেই অধ্যায়ের টেস্ট পায়।"
        actions={
          <Button variant="dark" onClick={() => open(null)}>
            <Plus aria-hidden="true" /> নতুন ভিডিও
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
          <EmptyState title="এখনো কোনো ভিডিও নেই" action={<Button onClick={() => open(null)}>প্রথম ভিডিও যোগ করো</Button>} />
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {q.data.map((v) => (
            <li key={v.id} className="card-brand flex flex-col gap-3 p-3">
              <div className="relative aspect-video overflow-hidden rounded-[10px] bg-ink">
                {v.youtubeId ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover" />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center text-sm text-white/70">লিংক যোগ হয়নি</span>
                )}
                <span aria-hidden="true" className="absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-full bg-orange text-white">
                  <Play className="ml-0.5 size-3.5" fill="currentColor" />
                </span>
              </div>
              <div className="min-w-0 flex-1 space-y-1 px-1">
                <p className="font-heading font-bold">{v.title}</p>
                <p className="text-sm text-ink-2">
                  {chapterName(v.chapterId)} · {formatBnDuration(v.durationSec)}
                </p>
                {!v.youtubeId && <p className="text-xs font-semibold text-warn">YouTube লিংক দেওয়া হয়নি</p>}
              </div>
              <div className="flex gap-2 px-1 pb-1">
                <Button size="sm" variant="outline" onClick={() => open(v)}>
                  <Pencil aria-hidden="true" /> এডিট
                </Button>
                <Button size="sm" variant="ghost" aria-label={`${v.title}: মুছে ফেলো`} onClick={() => setConfirm(v)}>
                  <Trash2 aria-hidden="true" /> মুছে ফেলো
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <VideoDialog key={dialogKey} video={editing} open={dialogOpen} onOpenChange={setDialogOpen} />

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ভিডিও মুছে ফেলবে?</DialogTitle>
            <DialogDescription>“{confirm?.title}” শিক্ষার্থীদের তালিকা থেকে সরে যাবে। YouTube-এর ভিডিওটা থাকবে। এটা ফেরানো যাবে না।</DialogDescription>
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
