"use client"

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { cssVar } from "./css-var"
import { toBnDigits } from "@/lib/bn"

export type TopicRow = {
  id: string
  name: string
  /** 0–100, or null when every question in the topic was skipped. */
  pct: number | null
  correct: number
  answered: number
  total: number
}

type LabelSlot = { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown }

type TooltipProps = { active?: boolean; payload?: { payload: TopicRow }[] }

function TopicTooltip({ active, payload }: TooltipProps) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  return (
    <div className="rounded-btn bg-surface px-3 py-2 text-sm shadow-card">
      <p className="font-heading font-semibold text-ink">{row.name}</p>
      <p className="text-ink-2">
        সঠিক <span className="num">{toBnDigits(row.correct)}</span> / উত্তর <span className="num">{toBnDigits(row.answered)}</span>
        {row.total > row.answered && <> (বাদ <span className="num">{toBnDigits(row.total - row.answered)}</span>)</>}
      </p>
    </div>
  )
}

/**
 * Ranked horizontal bars, one per topic, weakest first: one hue (orange token, validated against the
 * white surface), 20px bars with a 4px rounded end, value labels in text ink, hairline grid, hover tooltip.
 * The parent renders the same numbers as a table for screen readers.
 */
export default function TopicAccuracyChart({ rows }: { rows: TopicRow[] }) {
  const ink = cssVar("--color-ink")
  const ink2 = cssVar("--color-ink-2")
  const grid = cssVar("--color-al-2")
  const bar = cssVar("--color-orange")
  const hover = cssVar("--color-al-0")
  const data = rows.map((r) => ({ ...r, value: r.pct ?? 0 }))
  const height = Math.max(120, rows.length * 44 + 36)

  return (
    <div aria-hidden="true" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 48, bottom: 4, left: 4 }} barCategoryGap={12}>
          <CartesianGrid horizontal={false} stroke={grid} strokeWidth={1} />
          <XAxis
            type="number"
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={(v: number) => `${toBnDigits(v)}%`}
            tick={{ fill: ink2, fontSize: 12 }}
            axisLine={{ stroke: grid }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={140}
            tick={{ fill: ink, fontSize: 13 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip cursor={{ fill: hover }} content={<TopicTooltip />} />
          <Bar dataKey="value" fill={bar} barSize={20} minPointSize={2} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList
              dataKey="pct"
              // Drawn by hand: Recharts skips labels on zero-width bars, but a 0% topic needs its number most.
              content={(p: LabelSlot) => {
                const x = Number(p.x ?? 0) + Number(p.width ?? 0) + 6
                const y = Number(p.y ?? 0) + Number(p.height ?? 0) / 2
                const text = typeof p.value === "number" ? `${toBnDigits(Math.round(p.value))}%` : "উত্তর নেই"
                return (
                  <text x={x} y={y} dy="0.35em" fill={typeof p.value === "number" ? ink : ink2} fontSize={12} fontWeight={600}>
                    {text}
                  </text>
                )
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
