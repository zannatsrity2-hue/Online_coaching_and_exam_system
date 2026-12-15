"use client"

import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Check, ChevronDown, ChevronRight, ChevronUp, Pencil, Plus, Trash2, X } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton, SegTabs, SubjectIcon } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PageHeader } from "@/components/layout/page-header"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { SyllabusEdit, SyllabusNodeKind } from "@/types/admin"
import type { Level } from "@/types/syllabus"

const KIND_LABEL: Record<SyllabusNodeKind, string> = { subject: "বিষয়", chapter: "অধ্যায়", topic: "টপিক" }

type Edit = (e: SyllabusEdit) => Promise<unknown>

/** Inline "new name" input with save and cancel; Enter saves, Escape cancels. */
function NameInput({ label, initial = "", onSave, onCancel }: { label: string; initial?: string; onSave: (name: string) => Promise<unknown>; onCancel: () => void }) {
  const [value, setValue] = React.useState(initial)
  const [busy, setBusy] = React.useState(false)
  const save = async () => {
    if (!value.trim()) {
      toast.error("নাম খালি রাখা যাবে না")
      return
    }
    setBusy(true)
    try {
      await onSave(value.trim())
      onCancel()
    } catch {
      setBusy(false)
    }
  }
  return (
    <form
      className="flex min-w-0 flex-1 items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <Input
        autoFocus
        aria-label={label}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onCancel()}
        className="h-10 min-w-0 flex-1"
      />
      <Button type="submit" size="icon" variant="dark" disabled={busy} aria-label="সেভ করো">
        <Check aria-hidden="true" />
      </Button>
      <Button type="button" size="icon" variant="ghost" onClick={onCancel} aria-label="বাতিল">
        <X aria-hidden="true" />
      </Button>
    </form>
  )
}

/** One row of the tree: name plus rename, move, delete and (optionally) add-child actions. */
function NodeRow({
  kind,
  id,
  name,
  prefix,
  meta,
  first,
  last,
  edit,
  onDelete,
  toggle,
  addChild,
}: {
  kind: SyllabusNodeKind
  id: string
  name: string
  prefix?: React.ReactNode
  meta?: string
  first: boolean
  last: boolean
  edit: Edit
  onDelete: () => void
  toggle?: { open: boolean; onToggle: () => void; controls: string }
  addChild?: { label: string; onAdd: () => void }
}) {
  const [renaming, setRenaming] = React.useState(false)
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-x-2 gap-y-1 py-1">
      {renaming ? (
        <NameInput label={`${KIND_LABEL[kind]}ের নতুন নাম`} initial={name} onSave={(n) => edit({ op: "rename", kind, id, name: n })} onCancel={() => setRenaming(false)} />
      ) : (
        <>
          {toggle ? (
            <button
              type="button"
              onClick={toggle.onToggle}
              aria-expanded={toggle.open}
              aria-controls={toggle.controls}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-btn py-1.5 pr-2 text-left hover:bg-al-0"
            >
              <ChevronRight aria-hidden="true" className={cn("size-4 shrink-0 transition-transform motion-reduce:transition-none", toggle.open && "rotate-90")} />
              {prefix}
              <span className="min-w-0">
                <span className="block font-heading font-semibold">{name}</span>
                {meta && <span className="block text-xs text-ink-2">{meta}</span>}
              </span>
            </button>
          ) : (
            <span className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-6">
              {prefix}
              <span className="text-sm">{name}</span>
            </span>
          )}
          <span className="flex shrink-0 items-center">
            {addChild && (
              <Button size="sm" variant="ghost" onClick={addChild.onAdd} className="min-h-9 px-2.5">
                <Plus aria-hidden="true" /> <span className="hidden sm:inline">{addChild.label}</span>
                <span className="sr-only sm:hidden">{addChild.label}</span>
              </Button>
            )}
            <Button size="icon" variant="ghost" className="size-9" disabled={first} aria-label={`${name}: উপরে নাও`} onClick={() => void edit({ op: "move", kind, id, dir: -1 })}>
              <ChevronUp aria-hidden="true" />
            </Button>
            <Button size="icon" variant="ghost" className="size-9" disabled={last} aria-label={`${name}: নিচে নাও`} onClick={() => void edit({ op: "move", kind, id, dir: 1 })}>
              <ChevronDown aria-hidden="true" />
            </Button>
            <Button size="icon" variant="ghost" className="size-9" aria-label={`${name}: নাম বদলাও`} onClick={() => setRenaming(true)}>
              <Pencil aria-hidden="true" />
            </Button>
            <Button size="icon" variant="ghost" className="size-9 text-danger hover:text-danger" aria-label={`${name}: মুছে ফেলো`} onClick={onDelete}>
              <Trash2 aria-hidden="true" />
            </Button>
          </span>
        </>
      )}
    </div>
  )
}

/** Page 38: Level → Subject → Chapter → Topic editor. */
export function SyllabusEditorView() {
  const qc = useQueryClient()
  const [level, setLevel] = React.useState<Level>("ssc")
  const [open, setOpen] = React.useState<Set<string>>(new Set())
  const [adding, setAdding] = React.useState<{ kind: SyllabusNodeKind; parentId: string } | null>(null)
  const [confirm, setConfirm] = React.useState<{ kind: SyllabusNodeKind; id: string; name: string; children: number } | null>(null)
  const q = useQuery({ queryKey: qk.syllabus.tree, queryFn: api.syllabus.tree })

  const mutation = useMutation({
    mutationFn: (e: SyllabusEdit) => api.admin.editSyllabus(e),
    onSuccess: (_d, e) => {
      void qc.invalidateQueries({ queryKey: ["syllabus"] })
      if (e.op === "add") toast.success(`${KIND_LABEL[e.kind]} যোগ হয়েছে`)
      if (e.op === "rename") toast.success("নাম বদলানো হয়েছে")
      if (e.op === "delete") toast.success(`${KIND_LABEL[e.kind]} মুছে ফেলা হয়েছে`)
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "কাজটি করা যায়নি"),
  })
  const edit: Edit = (e) => mutation.mutateAsync(e)
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const startAdd = (kind: SyllabusNodeKind, parentId: string) => {
    setAdding({ kind, parentId })
    if (kind !== "subject") setOpen((s) => new Set(s).add(parentId))
  }

  const subjects = (q.data?.subjects ?? []).filter((s) => s.level === level)
  const chaptersOf = (sid: string) => (q.data?.chapters ?? []).filter((c) => c.subjectId === sid).sort((a, b) => a.number - b.number)
  const topicsOf = (cid: string) => (q.data?.topics ?? []).filter((t) => t.chapterId === cid)

  const addRow = (kind: SyllabusNodeKind, parentId: string, className?: string) =>
    adding?.kind === kind && adding.parentId === parentId ? (
      <li className={cn("py-2", className)}>
        <NameInput label={`নতুন ${KIND_LABEL[kind]}ের নাম`} onSave={(name) => edit({ op: "add", kind, parentId, name })} onCancel={() => setAdding(null)} />
      </li>
    ) : null

  return (
    <>
      <PageHeader
        title="সিলেবাস"
        lead="স্তর → বিষয় → অধ্যায় → টপিক। প্রশ্ন আর পরীক্ষা এই গাছ ধরেই সাজানো।"
        actions={
          <Button variant="dark" onClick={() => startAdd("subject", level)}>
            <Plus aria-hidden="true" /> নতুন বিষয়
          </Button>
        }
      />
      <SegTabs
        aria-label="স্তর"
        items={[
          { value: "ssc", label: "SSC" },
          { value: "hsc", label: "HSC" },
        ]}
        value={level}
        onValueChange={(l) => {
          setLevel(l)
          setAdding(null)
        }}
        className="mb-4"
      />

      {q.isPending ? (
        <ListSkeleton rows={6} />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => q.refetch()} />
        </div>
      ) : (
        <div className="card-brand p-2 sm:p-4">
          {subjects.length === 0 && !adding ? (
            <EmptyState compact title={`${level.toUpperCase()}-এ কোনো বিষয় নেই`} action={<Button onClick={() => startAdd("subject", level)}>বিষয় যোগ করো</Button>} />
          ) : (
            <ul aria-label={`${level.toUpperCase()} সিলেবাস`} className="divide-y divide-al-2">
              {addRow("subject", level)}
              {subjects.map((s, si) => {
                const chapters = chaptersOf(s.id)
                const sOpen = open.has(s.id)
                return (
                  <li key={s.id}>
                    <NodeRow
                      kind="subject"
                      id={s.id}
                      name={s.name}
                      prefix={
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-al-0">
                          <SubjectIcon name={s.icon} className="size-4" />
                        </span>
                      }
                      meta={`${toBnDigits(chapters.length)}টি অধ্যায়`}
                      first={si === 0}
                      last={si === subjects.length - 1}
                      edit={edit}
                      onDelete={() => setConfirm({ kind: "subject", id: s.id, name: s.name, children: chapters.length })}
                      toggle={{ open: sOpen, onToggle: () => toggle(s.id), controls: `sy-${s.id}` }}
                      addChild={{ label: "অধ্যায়", onAdd: () => startAdd("chapter", s.id) }}
                    />
                    {sOpen && (
                      <ul id={`sy-${s.id}`} aria-label={`${s.name}: অধ্যায়`} className="mb-2 ml-3 border-l-2 border-al-2 pl-2 sm:ml-6 sm:pl-3">
                        {chapters.length === 0 && adding?.parentId !== s.id && <li className="py-2 pl-6 text-sm text-ink-2">এখনো কোনো অধ্যায় নেই।</li>}
                        {chapters.map((c, ci) => {
                          const topics = topicsOf(c.id)
                          const cOpen = open.has(c.id)
                          return (
                            <li key={c.id}>
                              <NodeRow
                                kind="chapter"
                                id={c.id}
                                name={c.name}
                                prefix={<span className="num w-6 shrink-0 text-right text-sm font-bold text-ink-2">{toBnDigits(c.number)}.</span>}
                                meta={`${toBnDigits(topics.length)}টি টপিক`}
                                first={ci === 0}
                                last={ci === chapters.length - 1}
                                edit={edit}
                                onDelete={() => setConfirm({ kind: "chapter", id: c.id, name: c.name, children: topics.length })}
                                toggle={{ open: cOpen, onToggle: () => toggle(c.id), controls: `sy-${c.id}` }}
                                addChild={{ label: "টপিক", onAdd: () => startAdd("topic", c.id) }}
                              />
                              {cOpen && (
                                <ul id={`sy-${c.id}`} aria-label={`${c.name}: টপিক`} className="mb-1 ml-3 border-l-2 border-dashed border-al-2 pl-2 sm:ml-6 sm:pl-3">
                                  {topics.length === 0 && adding?.parentId !== c.id && <li className="py-2 pl-6 text-sm text-ink-2">এখনো কোনো টপিক নেই।</li>}
                                  {topics.map((t, ti) => (
                                    <li key={t.id}>
                                      <NodeRow
                                        kind="topic"
                                        id={t.id}
                                        name={t.name}
                                        first={ti === 0}
                                        last={ti === topics.length - 1}
                                        edit={edit}
                                        onDelete={() => setConfirm({ kind: "topic", id: t.id, name: t.name, children: 0 })}
                                      />
                                    </li>
                                  ))}
                                  {addRow("topic", c.id)}
                                </ul>
                              )}
                            </li>
                          )
                        })}
                        {addRow("chapter", s.id)}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm ? `${KIND_LABEL[confirm.kind]} মুছে ফেলবে?` : ""}</DialogTitle>
            <DialogDescription>
              “{confirm?.name}”
              {confirm && confirm.children > 0 ? ` আর এর ভেতরের ${toBnDigits(confirm.children)}টি ${confirm.kind === "subject" ? "অধ্যায় (টপিকসহ)" : "টপিক"}` : ""} মুছে যাবে। এখানে
              প্রশ্ন বা পরীক্ষা থাকলে মুছে ফেলা যাবে না। এটা ফেরানো যাবে না।
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">বাতিল</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={mutation.isPending}
              onClick={() =>
                confirm &&
                mutation.mutate({ op: "delete", kind: confirm.kind, id: confirm.id }, { onSuccess: () => setConfirm(null), onError: () => setConfirm(null) })
              }
            >
              মুছে ফেলো
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
