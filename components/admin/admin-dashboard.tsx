"use client"

import Link from "next/link"
import dynamic from "next/dynamic"
import { useQuery } from "@tanstack/react-query"
import { CalendarClock, GraduationCap, Megaphone, ShieldAlert, UserPlus, UserRoundCheck, Users } from "lucide-react"
import { ErrorState, PageSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDate, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"

export const SimpleBarChart = dynamic(() => import("@/components/charts/simple-bar-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-56 w-full" />,
})

/** "১৫ ডিসে" for a YYYY-MM-DD day key. */
export const dayLabel = (day: string) => formatBnDate(`${day}T12:00:00+06:00`, { short: true, year: false })

/** A chart card with its numbers in a collapsible table, so nothing depends on seeing the chart. */
export function ChartCard({
  id,
  title,
  lead,
  chart,
  head,
  rows,
  className,
}: {
  id: string
  title: string
  lead?: string
  chart: React.ReactNode
  head: string[]
  rows: (string | number)[][]
  className?: string
}) {
  return (
    <section aria-labelledby={id} className={cn("card-brand space-y-3 p-5", className)}>
      <div className="space-y-1">
        <h2 id={id} className="text-h3">
          {title}
        </h2>
        {lead && <p className="text-sm text-ink-2">{lead}</p>}
      </div>
      {chart}
      <details className="group">
        <summary className="cursor-pointer text-sm font-semibold text-ink-2 hover:text-ink">টেবিলে দেখো</summary>
        <div className="mt-2 max-h-72 overflow-auto">
          <Table>
            <caption className="sr-only">{title}</caption>
            <TableHeader>
              <TableRow>
                {head.map((h, i) => (
                  <TableHead key={h} className={i > 0 ? "text-right" : undefined}>
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, ri) => (
                <TableRow key={ri}>
                  {r.map((c, i) => (
                    <TableCell key={i} className={i > 0 ? "num text-right" : undefined}>
                      {typeof c === "number" ? toBnDigits(c) : c}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </details>
    </section>
  )
}

/** Page 35: admin dashboard. */
export function AdminDashboardView() {
  const q = useQuery({ queryKey: qk.admin.dashboard, queryFn: api.admin.dashboard })

  if (q.isPending) return <PageSkeleton />
  if (q.isError) {
    return (
      <div className="card-brand">
        <ErrorState onRetry={() => q.refetch()} />
      </div>
    )
  }
  const d = q.data
  const tiles = [
    { label: "মোট শিক্ষার্থী", value: d.students, icon: GraduationCap, href: "/admin/users" },
    { label: "শিক্ষক", value: d.teachers, icon: Users, href: "/admin/users?tab=teacher" },
    { label: "আজ সক্রিয়", value: d.activeToday, icon: UserRoundCheck, href: "/admin/reports" },
    { label: "এই সপ্তাহের লাইভ পরীক্ষা", value: d.examsThisWeek, icon: CalendarClock, href: "/admin/reports" },
    { label: "অপেক্ষমাণ রিপোর্ট", value: d.pendingReports, icon: ShieldAlert, href: "/admin/moderation", hot: d.pendingReports > 0 },
  ]
  const totalAttempts = d.attemptsPerDay.reduce((s, x) => s + x.count, 0)

  return (
    <div className="space-y-8">
      <PageHeader
        title="অ্যাডমিন ড্যাশবোর্ড"
        lead="পুরো কোচিংয়ের অবস্থা, এক নজরে।"
        actions={
          <>
            <Button asChild variant="dark">
              <Link href="/admin/notices">
                <Megaphone aria-hidden="true" /> নোটিশ পাঠাও
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/users?new=1">
                <UserPlus aria-hidden="true" /> ব্যবহারকারী যোগ করো
              </Link>
            </Button>
          </>
        }
      />

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map((t) => (
          <li key={t.label}>
            <Link
              href={t.href}
              className={cn("card-brand card-hover flex h-full flex-col gap-3 p-5", t.hot && "shadow-[0_1px_0_rgb(0_0_0/0.06),inset_0_0_0_2px_var(--color-peach)]")}
            >
              <span className={cn("flex size-10 items-center justify-center rounded-full", t.hot ? "bg-orange text-white" : "bg-al-0 text-ink")}>
                <t.icon aria-hidden="true" className="size-5" />
              </span>
              <span>
                <span className="num block text-3xl font-extrabold">{toBnDigits(t.value)}</span>
                <span className="text-sm text-ink-2">{t.label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
        <ChartCard
          id="ad-attempts"
          title="প্রতিদিন জমা হওয়া পরীক্ষা"
          lead={`গত ১৪ দিনে মোট ${toBnDigits(totalAttempts)}টি`}
          chart={<SimpleBarChart data={d.attemptsPerDay.map((x) => ({ id: x.day, label: dayLabel(x.day), value: x.count }))} unit="টি পরীক্ষা" showValues={false} />}
          head={["দিন", "পরীক্ষা"]}
          rows={d.attemptsPerDay.map((x) => [dayLabel(x.day), x.count])}
        />
        <ChartCard
          id="ad-batches"
          title="ব্যাচে শিক্ষার্থী"
          lead={`${toBnDigits(d.batches)}টি ব্যাচ`}
          chart={<SimpleBarChart data={d.studentsPerBatch.map((b) => ({ id: b.batchId, label: b.name.replace(" — ", " "), value: b.count }))} unit="জন" />}
          head={["ব্যাচ", "শিক্ষার্থী"]}
          rows={d.studentsPerBatch.map((b) => [b.name, b.count])}
        />
      </div>
    </div>
  )
}
