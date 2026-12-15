"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { CheckCheck, Megaphone, MessageCircleQuestion, MessagesSquare, Radio, Trophy, type LucideIcon } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton, SegTabs, useNow } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { dhakaDayKey, formatBnDayLabel, formatBnRelative, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { Notification, NotificationType } from "@/types/notification"

const ICONS: Record<NotificationType, LucideIcon> = {
  exam: Radio,
  result: Trophy,
  doubt: MessageCircleQuestion,
  notice: Megaphone,
  chat: MessagesSquare,
}

const FILTERS = [
  { value: "all", label: "সব" },
  { value: "unread", label: "না পড়া" },
] as const

/** Page 23: notifications grouped by day, unread dot, mark all read. Used by students and teachers. */
export function NotificationsView() {
  const qc = useQueryClient()
  const now = useNow()
  const [filter, setFilter] = React.useState<"all" | "unread">("all")
  const q = useQuery({ queryKey: qk.notifications, queryFn: api.notifications.list })

  const setRead = (ids: string[] | "all") =>
    qc.setQueryData<Notification[]>(qk.notifications, (list) => list?.map((n) => (ids === "all" || ids.includes(n.id) ? { ...n, read: true } : n)))

  const markAll = useMutation({
    mutationFn: api.notifications.markAllRead,
    onMutate: () => setRead("all"),
    onSuccess: () => toast.success("সব নোটিফিকেশন পড়া হয়েছে"),
    onError: () => {
      void qc.invalidateQueries({ queryKey: qk.notifications })
      toast.error("সেভ করা যায়নি")
    },
  })
  const markOne = useMutation({
    mutationFn: (id: string) => api.notifications.markRead(id),
    onMutate: (id) => setRead([id]),
  })

  const all = q.data ?? []
  const unread = all.filter((n) => !n.read).length
  const list = all.filter((n) => filter === "all" || !n.read).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const groups = new Map<string, Notification[]>()
  for (const n of list) {
    const key = dhakaDayKey(n.createdAt)
    groups.set(key, [...(groups.get(key) ?? []), n])
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="নোটিফিকেশন"
        lead={unread ? `${toBnDigits(unread)}টি নতুন` : "সব পড়া হয়ে গেছে"}
        actions={
          <>
            <SegTabs aria-label="কোনগুলো দেখবে" size="sm" items={FILTERS} value={filter} onValueChange={setFilter} panelIdPrefix="ntf" />
            <Button variant="dark" size="sm" disabled={!unread || markAll.isPending} onClick={() => markAll.mutate()}>
              <CheckCheck aria-hidden="true" /> সব পড়া হয়েছে
            </Button>
          </>
        }
      />
      <div id={`ntf-${filter}`} role="tabpanel" aria-labelledby={`ntf-tab-${filter}`}>
        {q.isPending ? (
          <ListSkeleton rows={5} />
        ) : q.isError ? (
          <div className="card-brand">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : list.length === 0 ? (
          <div className="card-brand">
            <EmptyState title={filter === "unread" ? "না পড়া কোনো নোটিফিকেশন নেই" : "কোনো নোটিফিকেশন নেই"} />
          </div>
        ) : (
          <div className="space-y-6">
            {[...groups.entries()].map(([day, items]) => (
              <section key={day} aria-labelledby={`day-${day}`} className="space-y-2">
                <h2 id={`day-${day}`} className="font-heading text-sm font-semibold text-ink-2">
                  {now === null ? "" : formatBnDayLabel(day, now)}
                </h2>
                <ul className="card-brand divide-y divide-al-2 overflow-hidden">
                  {items.map((n) => {
                    const Icon = ICONS[n.type]
                    return (
                      <li key={n.id}>
                        <Link
                          href={n.href}
                          onClick={() => !n.read && markOne.mutate(n.id)}
                          className={cn("flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-al-0 sm:px-5", !n.read && "bg-orange-tint/60")}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center rounded-full",
                              n.read ? "bg-al-0 text-ink-2" : "bg-ink text-white"
                            )}
                          >
                            <Icon className="size-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={cn("block font-heading", n.read ? "font-semibold" : "font-bold")}>
                              {!n.read && <span className="sr-only">নতুন: </span>}
                              {n.title}
                            </span>
                            <span className="block text-sm text-ink-2">{n.body}</span>
                            <span className="mt-0.5 block text-xs text-ink-2">{now === null ? "" : formatBnRelative(n.createdAt, now)}</span>
                          </span>
                          {!n.read && <span aria-hidden="true" className="mt-2 size-2.5 shrink-0 rounded-full bg-orange" />}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
