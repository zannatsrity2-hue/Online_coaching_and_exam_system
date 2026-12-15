"use client"

import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { BellOff, Check, Flag, Trash2 } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PageHeader } from "@/components/layout/page-header"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDateTime, formatBnTime, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { ModerationAction, ModerationItem, ModerationLogEntry } from "@/types/admin"

const MUTE_OPTIONS = [
  { hours: 1, label: "১ ঘণ্টা" },
  { hours: 24, label: "২৪ ঘণ্টা" },
  { hours: 168, label: "৭ দিন" },
]

const LOG_LABEL: Record<ModerationAction, string> = { delete: "মুছে ফেলা হয়েছে", mute: "মিউট করা হয়েছে", dismiss: "খারিজ" }

function logText(l: ModerationLogEntry) {
  if (l.action !== "mute") return LOG_LABEL[l.action]
  const opt = MUTE_OPTIONS.find((o) => o.hours === l.muteHours)
  return `${opt?.label ?? `${toBnDigits(l.muteHours ?? 0)} ঘণ্টা`} মিউট`
}

function Item({ item, onAction }: { item: ModerationItem; onAction: (kind: "delete" | "mute" | "dismiss", item: ModerationItem) => void }) {
  const m = item.message
  return (
    <li className="card-brand space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-heading font-bold">{item.roomName}</span>
        <span className="text-ink-2">{formatBnDateTime(m.createdAt)}</span>
      </div>
      <ol aria-label="আশেপাশের বার্তা" className="space-y-1.5 rounded-btn bg-al-0 p-2">
        {item.context.map((c) => {
          const flagged = c.id === m.id
          return (
            <li key={c.id} className={cn("rounded-btn px-3 py-2 text-sm", flagged ? "border border-danger bg-danger-tint" : "bg-surface")}>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
                <span className="font-semibold text-ink">{c.senderName}</span>
                {c.senderRole === "teacher" && <span className="rounded-full bg-ink px-1.5 py-px text-[11px] font-semibold text-white">শিক্ষক</span>}
                <span className="num">{formatBnTime(c.createdAt)}</span>
                {flagged && (
                  <span className="inline-flex items-center gap-1 font-semibold text-danger">
                    <Flag aria-hidden="true" className="size-3.5" /> রিপোর্ট করা
                  </span>
                )}
              </p>
              <p className={cn("mt-0.5", flagged && "font-semibold")}>{c.text}</p>
            </li>
          )
        })}
      </ol>
      {item.senderMutedUntil && <p className="text-xs font-semibold text-warn">{m.senderName} {formatBnDateTime(item.senderMutedUntil)} পর্যন্ত মিউট আছে।</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="destructive" onClick={() => onAction("delete", item)}>
          <Trash2 aria-hidden="true" /> বার্তা মুছে ফেলো
        </Button>
        {m.senderRole === "student" && (
          <Button size="sm" variant="outline" onClick={() => onAction("mute", item)}>
            <BellOff aria-hidden="true" /> {m.senderName}-কে মিউট
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => onAction("dismiss", item)}>
          <Check aria-hidden="true" /> খারিজ করো
        </Button>
      </div>
    </li>
  )
}

/** Page 41: reported chat messages. */
export function ModerationView() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: qk.admin.moderation, queryFn: api.admin.moderation })
  const [pending, setPending] = React.useState<{ kind: "delete" | "mute"; item: ModerationItem } | null>(null)
  const [hours, setHours] = React.useState("24")

  const act = useMutation({
    mutationFn: (a: { kind: ModerationAction; item: ModerationItem; hours?: number }) => api.admin.moderate(a.item.message.id, a.kind, a.hours),
    onSuccess: (_d, a) => {
      toast.success(a.kind === "delete" ? "বার্তা মুছে ফেলা হয়েছে" : a.kind === "mute" ? `${a.item.message.senderName}-কে মিউট করা হয়েছে` : "রিপোর্ট খারিজ করা হয়েছে")
      setPending(null)
      void qc.invalidateQueries({ queryKey: qk.admin.all })
      void qc.invalidateQueries({ queryKey: ["chat"] })
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "কাজটি করা যায়নি"),
  })

  const onAction = (kind: "delete" | "mute" | "dismiss", item: ModerationItem) => {
    if (kind === "dismiss") act.mutate({ kind, item })
    else {
      setHours("24")
      setPending({ kind, item })
    }
  }

  return (
    <>
      <PageHeader title="চ্যাট মডারেশন" lead="শিক্ষার্থী বা শিক্ষকরা যে বার্তা রিপোর্ট করেছে, পুরনোটা আগে।" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="md-queue" className="space-y-3">
          <h2 id="md-queue" className="text-h3">
            অপেক্ষমাণ {q.data ? <span className="num">({toBnDigits(q.data.items.length)})</span> : null}
          </h2>
          {q.isPending ? (
            <ListSkeleton rows={3} />
          ) : q.isError ? (
            <div className="card-brand">
              <ErrorState onRetry={() => q.refetch()} />
            </div>
          ) : q.data.items.length === 0 ? (
            <div className="card-brand">
              <EmptyState title="রিপোর্ট করা কোনো বার্তা নেই" description="নতুন রিপোর্ট এলে এখানে দেখা যাবে।" />
            </div>
          ) : (
            <ul className="space-y-4">
              {q.data.items.map((it) => (
                <Item key={it.message.id} item={it} onAction={onAction} />
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="md-log" className="card-brand h-fit space-y-3 p-5">
          <h2 id="md-log" className="text-h3">
            সাম্প্রতিক সিদ্ধান্ত
          </h2>
          {!q.data || q.data.log.length === 0 ? (
            <p className="text-sm text-ink-2">এখনো কোনো সিদ্ধান্ত নেওয়া হয়নি।</p>
          ) : (
            <ol className="divide-y divide-al-2">
              {q.data.log.map((l) => (
                <li key={l.id} className="space-y-0.5 py-2.5 text-sm">
                  <p>
                    <span className="font-semibold">{l.senderName}</span> · {logText(l)}
                  </p>
                  <p className="truncate text-ink-2">{l.text}</p>
                  <p className="text-xs text-ink-2">{formatBnDateTime(l.at)}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{pending?.kind === "delete" ? "বার্তা মুছে ফেলবে?" : `${pending?.item.message.senderName}-কে মিউট করবে?`}</DialogTitle>
            <DialogDescription>
              {pending?.kind === "delete"
                ? "বার্তাটি সবার চ্যাট থেকে সরে যাবে। এটা ফেরানো যাবে না।"
                : "এই সময় সে চ্যাটে বার্তা পাঠাতে পারবে না, তবে পড়তে পারবে। রিপোর্টটিও বন্ধ হবে।"}
            </DialogDescription>
          </DialogHeader>
          {pending?.kind === "mute" && (
            <RadioGroup value={hours} onValueChange={setHours} aria-label="মিউটের সময়" className="gap-3">
              {MUTE_OPTIONS.map((o) => (
                <div key={o.hours} className="flex items-center gap-2">
                  <RadioGroupItem id={`md-h-${o.hours}`} value={String(o.hours)} />
                  <Label htmlFor={`md-h-${o.hours}`} className="font-normal">
                    {o.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">বাতিল</Button>
            </DialogClose>
            <Button
              variant={pending?.kind === "delete" ? "destructive" : "dark"}
              disabled={act.isPending}
              onClick={() => pending && act.mutate({ kind: pending.kind, item: pending.item, hours: pending.kind === "mute" ? Number(hours) : undefined })}
            >
              {act.isPending ? "হচ্ছে…" : pending?.kind === "delete" ? "মুছে ফেলো" : "মিউট করো"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
