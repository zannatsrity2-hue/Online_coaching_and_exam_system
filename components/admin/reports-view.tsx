"use client"

import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { Download } from "lucide-react"
import { EmptyState, ErrorState, PageSkeleton, SegTabs } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { PageHeader } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { bnPercent, dhakaDayKey, formatBnDate, toBnDigits } from "@/lib/bn"
import { downloadCsv } from "@/lib/import-table"
import type { AdminReports, ReportRange } from "@/types/admin"
import { ChartCard, dayLabel, SimpleBarChart } from "./admin-dashboard"

type Preset = "7" | "30" | "90" | "custom"
const DAY = 86_400_000

/** Last `days` days up to today, as Dhaka day keys. */
function presetRange(days: number): ReportRange {
  const now = Date.now()
  return { from: dhakaDayKey(now - (days - 1) * DAY), to: dhakaDayKey(now) }
}

const pctText = (v: number | null) => (v === null ? "—" : bnPercent(v))
const pctNum = (v: number | null) => (v === null ? null : Math.round(v * 100))

function exportCsv(r: AdminReports) {
  downloadCsv(`reports-${r.range.from}-to-${r.range.to}.csv`, [
    ["section", "name", "students", "participants", "attempts", "avg_%"],
    ...r.batches.map((b) => ["batch", b.name, b.students, b.participants, b.attempts, b.avgPercent === null ? "" : Math.round(b.avgPercent * 100)]),
    ...r.subjects.map((s) => ["subject", `${s.name} (${s.level.toUpperCase()})`, "", "", s.attempts, s.avgPercent === null ? "" : Math.round(s.avgPercent * 100)]),
    ...r.participation.map((p) => ["day", p.day, "", p.students, p.attempts, ""]),
  ])
}

/** Page 40: batch comparison, subject averages and participation over a date range. */
export function ReportsView() {
  const [preset, setPreset] = React.useState<Preset>("30")
  const [range, setRange] = React.useState<ReportRange>(() => presetRange(30))
  const [draft, setDraft] = React.useState<ReportRange>(range)
  const [error, setError] = React.useState("")
  const q = useQuery({ queryKey: qk.admin.reports(range), queryFn: () => api.admin.reports(range) })

  const choose = (p: Preset) => {
    setPreset(p)
    setError("")
    if (p !== "custom") {
      const r = presetRange(Number(p))
      setRange(r)
      setDraft(r)
    }
  }
  const applyCustom = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.from || !draft.to) return setError("দুটো তারিখই দাও")
    if (draft.from > draft.to) return setError("শুরুর তারিখ শেষের তারিখের আগে হতে হবে")
    if ((new Date(draft.to).getTime() - new Date(draft.from).getTime()) / DAY > 365) return setError("সর্বোচ্চ এক বছরের রিপোর্ট দেখা যায়")
    setError("")
    setRange(draft)
  }

  const r = q.data
  const totalAttempts = r?.participation.reduce((s, p) => s + p.attempts, 0) ?? 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="রিপোর্ট"
        lead={`${formatBnDate(`${range.from}T12:00:00+06:00`)} — ${formatBnDate(`${range.to}T12:00:00+06:00`)}`}
        actions={
          <Button variant="outline" disabled={!r || totalAttempts === 0} onClick={() => r && exportCsv(r)}>
            <Download aria-hidden="true" /> CSV এক্সপোর্ট
          </Button>
        }
      />

      <div className="card-brand flex flex-wrap items-end gap-4 p-4">
        <SegTabs
          aria-label="সময়সীমা"
          items={[
            { value: "7", label: "৭ দিন" },
            { value: "30", label: "৩০ দিন" },
            { value: "90", label: "৯০ দিন" },
            { value: "custom", label: "নিজে বাছো" },
          ]}
          value={preset}
          onValueChange={choose}
        />
        {preset === "custom" && (
          <form noValidate onSubmit={applyCustom} className="flex flex-wrap items-end gap-3">
            <Field className="w-auto">
              <FieldLabel htmlFor="rp-from">শুরু</FieldLabel>
              <Input id="rp-from" type="date" value={draft.from} max={draft.to} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} aria-invalid={!!error} />
            </Field>
            <Field className="w-auto">
              <FieldLabel htmlFor="rp-to">শেষ</FieldLabel>
              <Input id="rp-to" type="date" value={draft.to} min={draft.from} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} aria-invalid={!!error} />
            </Field>
            <Button type="submit" variant="dark">
              দেখাও
            </Button>
            {error && <FieldError className="basis-full">{error}</FieldError>}
          </form>
        )}
      </div>

      {q.isPending ? (
        <PageSkeleton />
      ) : q.isError ? (
        <div className="card-brand">
          <ErrorState onRetry={() => q.refetch()} />
        </div>
      ) : !r || totalAttempts === 0 ? (
        <div className="card-brand">
          <EmptyState title="এই সময়ে কোনো পরীক্ষা জমা হয়নি" description="অন্য সময়সীমা বেছে দেখো।" />
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { k: "জমা হওয়া পরীক্ষা", v: toBnDigits(totalAttempts) },
              { k: "অংশ নেওয়া শিক্ষার্থী", v: toBnDigits(r.students) },
              { k: "সক্রিয় দিন", v: toBnDigits(r.participation.filter((p) => p.attempts > 0).length) },
              { k: "বিষয়", v: toBnDigits(r.subjects.length) },
            ].map((t) => (
              <div key={t.k} className="card-brand space-y-1 p-5">
                <dt className="text-sm text-ink-2">{t.k}</dt>
                <dd className="num text-2xl font-extrabold">{t.v}</dd>
              </div>
            ))}
          </dl>

          <ChartCard
            id="rp-part"
            title="দিনভিত্তিক অংশগ্রহণ"
            lead="প্রতিদিন কতটি পরীক্ষা জমা হয়েছে।"
            chart={
              <SimpleBarChart
                data={r.participation.map((p) => ({ id: p.day, label: dayLabel(p.day), value: p.attempts, detail: `${toBnDigits(p.students)} জন শিক্ষার্থী` }))}
                unit="টি পরীক্ষা"
                showValues={r.participation.length <= 14}
              />
            }
            head={["দিন", "পরীক্ষা", "শিক্ষার্থী"]}
            rows={r.participation.filter((p) => p.attempts > 0).map((p) => [dayLabel(p.day), p.attempts, p.students])}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              id="rp-batch"
              title="ব্যাচের তুলনা"
              lead="ব্যাচভিত্তিক গড় নম্বর (%)।"
              chart={
                <SimpleBarChart
                  data={r.batches.map((b) => ({ id: b.batchId, label: b.name.replace(" — ", " "), value: pctNum(b.avgPercent), detail: `${toBnDigits(b.participants)}/${toBnDigits(b.students)} জন অংশ নিয়েছে` }))}
                  format={(v) => `${toBnDigits(v)}%`}
                  max={100}
                />
              }
              head={["ব্যাচ", "শিক্ষার্থী", "অংশ নিয়েছে", "পরীক্ষা", "গড়"]}
              rows={r.batches.map((b) => [b.name, b.students, b.participants, b.attempts, pctText(b.avgPercent)])}
            />
            <ChartCard
              id="rp-subj"
              title="বিষয়ভিত্তিক গড়"
              lead="সবচেয়ে কম গড় আগে।"
              chart={
                <SimpleBarChart
                  data={r.subjects.map((s) => ({ id: s.subjectId, label: s.name, value: pctNum(s.avgPercent), detail: `${s.level.toUpperCase()} · ${toBnDigits(s.attempts)}টি পরীক্ষা` }))}
                  format={(v) => `${toBnDigits(v)}%`}
                  max={100}
                />
              }
              head={["বিষয়", "পরীক্ষা", "গড়"]}
              rows={r.subjects.map((s) => [`${s.name} (${s.level.toUpperCase()})`, s.attempts, pctText(s.avgPercent)])}
            />
          </div>
        </>
      )}
    </div>
  )
}
