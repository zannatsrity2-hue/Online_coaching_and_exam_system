"use client"

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { cssVar } from "./css-var"
import { formatBnDate, toBnDigits } from "@/lib/bn"
import type { TimelinePoint } from "@/types/progress"

type Row = TimelinePoint & { pct: number; label: string }
type TooltipProps = { active?: boolean; payload?: { payload: Row }[] }

function PointTooltip({ active, payload }: TooltipProps) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  return (
    <div className="rounded-btn bg-surface px-3 py-2 text-sm shadow-card">
      <p className="font-heading font-semibold text-ink">{formatBnDate(row.date + "T12:00:00+06:00")}</p>
      <p className="text-ink-2">
        নির্ভুলতা <span className="num font-semibold text-ink">{toBnDigits(Math.round(row.pct))}%</span>
      </p>
      <p className="text-ink-2">
        <span className="num">{toBnDigits(row.tests)}</span>টি পরীক্ষা · <span className="num">{toBnDigits(row.answered)}</span>টি উত্তর
      </p>
    </div>
  )
}

/**
 * Accuracy per exam day. One series, so no legend: orange 2px line (validated token), 8px points with a
 * 2px surface ring, hairline horizontal grid, crosshair tooltip. The page also renders a table view.
 */
export default function ProgressLineChart({ points }: { points: TimelinePoint[] }) {
  const ink2 = cssVar("--color-ink-2")
  const grid = cssVar("--color-al-2")
  const line = cssVar("--color-orange")
  const surface = cssVar("--color-surface")
  const data: Row[] = points.map((p) => ({
    ...p,
    pct: p.accuracy * 100,
    label: formatBnDate(p.date + "T12:00:00+06:00", { short: true, year: false }),
  }))

  return (
    <div aria-hidden="true" className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: -8 }}>
          <CartesianGrid vertical={false} stroke={grid} strokeWidth={1} />
          <XAxis dataKey="label" tick={{ fill: ink2, fontSize: 12 }} axisLine={{ stroke: grid }} tickLine={false} interval="preserveStartEnd" />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={(v: number) => `${toBnDigits(v)}%`}
            tick={{ fill: ink2, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip cursor={{ stroke: ink2, strokeWidth: 1 }} content={<PointTooltip />} />
          <Line
            type="monotone"
            dataKey="pct"
            stroke={line}
            strokeWidth={2}
            dot={{ r: 4, fill: line, stroke: surface, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: line, stroke: surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
