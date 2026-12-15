"use client"

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { cssVar } from "./css-var"
import { toBnDigits } from "@/lib/bn"

type Row = { band: number; count: number; label: string }
type TooltipProps = { active?: boolean; payload?: { payload: Row }[] }

const bandLabel = (b: number) => `${toBnDigits(b * 10)}–${toBnDigits(b === 9 ? 100 : b * 10 + 9)}%`

function BandTooltip({ active, payload }: TooltipProps) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  return (
    <div className="rounded-btn bg-surface px-3 py-2 text-sm shadow-card">
      <p className="font-heading font-semibold text-ink">{bandLabel(row.band)} নম্বর</p>
      <p className="text-ink-2">
        <span className="num font-semibold text-ink">{toBnDigits(row.count)}</span> জন শিক্ষার্থী
      </p>
    </div>
  )
}

/**
 * How many students scored in each 10% band. One series, one hue (orange token, validated on the
 * white surface), ≤24px bars with a 4px rounded top, count labels in text ink, hairline grid, tooltip.
 * The page renders the same numbers as a table.
 */
export default function ScoreDistributionChart({ distribution }: { distribution: { band: number; count: number }[] }) {
  const ink = cssVar("--color-ink")
  const ink2 = cssVar("--color-ink-2")
  const grid = cssVar("--color-al-2")
  const bar = cssVar("--color-orange")
  const hover = cssVar("--color-al-0")
  const data: Row[] = distribution.map((d) => ({ ...d, label: toBnDigits(d.band * 10) }))
  const max = Math.max(1, ...distribution.map((d) => d.count))

  return (
    <div aria-hidden="true" className="h-60">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 8, bottom: 4, left: -16 }}>
          <CartesianGrid vertical={false} stroke={grid} strokeWidth={1} />
          <XAxis dataKey="label" tick={{ fill: ink2, fontSize: 12 }} axisLine={{ stroke: grid }} tickLine={false} />
          <YAxis allowDecimals={false} domain={[0, max]} tick={{ fill: ink2, fontSize: 12 }} tickFormatter={(v: number) => toBnDigits(v)} axisLine={false} tickLine={false} width={40} />
          <Tooltip cursor={{ fill: hover }} content={<BandTooltip />} />
          <Bar dataKey="count" fill={bar} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            <LabelList dataKey="count" position="top" formatter={(v: unknown) => (typeof v === "number" && v > 0 ? toBnDigits(v) : "")} style={{ fill: ink, fontSize: 12, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
