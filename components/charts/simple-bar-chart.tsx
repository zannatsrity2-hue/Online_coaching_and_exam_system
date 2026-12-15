"use client"

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { cssVar } from "./css-var"
import { toBnDigits } from "@/lib/bn"

export type BarDatum = { id: string; label: string; value: number | null; detail?: string }
type TooltipProps = { active?: boolean; payload?: { payload: BarDatum }[]; format: (v: number) => string; unit?: string }

function BarTip({ active, payload, format, unit }: TooltipProps) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  return (
    <div className="rounded-btn bg-surface px-3 py-2 text-sm shadow-card">
      <p className="font-heading font-semibold text-ink">{row.label}</p>
      <p className="text-ink-2">
        {row.value === null ? "তথ্য নেই" : <span className="num font-semibold text-ink">{format(row.value)}</span>}
        {row.value !== null && unit ? ` ${unit}` : ""}
      </p>
      {row.detail && <p className="text-xs text-ink-2">{row.detail}</p>}
    </div>
  )
}

/**
 * One series of bars (counts or percentages). One hue (the validated orange token), bars ≤24px with
 * a 4px rounded top, value labels in text ink only when `showValues`, hairline grid, hover tooltip.
 * Pages always render the same numbers as a table, so the chart itself is aria-hidden.
 */
export default function SimpleBarChart({
  data,
  format = (v) => toBnDigits(v),
  max,
  height = 220,
  showValues = true,
  unit,
}: {
  data: BarDatum[]
  format?: (v: number) => string
  /** Fixed top of the y axis, e.g. 100 for percentages. */
  max?: number
  height?: number
  showValues?: boolean
  /** Word after the value in the tooltip, e.g. "টি পরীক্ষা". */
  unit?: string
}) {
  const ink = cssVar("--color-ink")
  const ink2 = cssVar("--color-ink-2")
  const grid = cssVar("--color-al-2")
  const bar = cssVar("--color-orange")
  const hover = cssVar("--color-al-0")
  const top = max ?? Math.max(1, ...data.map((d) => d.value ?? 0))

  return (
    <div aria-hidden="true" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: showValues ? 20 : 8, right: 8, bottom: 4, left: -12 }}>
          <CartesianGrid vertical={false} stroke={grid} strokeWidth={1} />
          <XAxis dataKey="label" tick={{ fill: ink2, fontSize: 12 }} axisLine={{ stroke: grid }} tickLine={false} interval="preserveStartEnd" minTickGap={8} />
          <YAxis allowDecimals={false} domain={[0, top]} tick={{ fill: ink2, fontSize: 12 }} tickFormatter={(v: number) => format(v)} axisLine={false} tickLine={false} width={44} />
          <Tooltip cursor={{ fill: hover }} content={<BarTip format={format} unit={unit} />} />
          <Bar dataKey="value" fill={bar} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {showValues && (
              <LabelList
                dataKey="value"
                position="top"
                formatter={(v: unknown) => (typeof v === "number" && v > 0 ? format(v) : "")}
                style={{ fill: ink, fontSize: 12, fontWeight: 600 }}
              />
            )}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
