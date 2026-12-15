"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

type Segment = { kind: "text" | "inline" | "block"; value: string }

/** Split "a $x^2$ b $$y$$" into text / inline-math / block-math pieces. `\$` stays a literal dollar. */
export function splitMath(input: string): Segment[] {
  const out: Segment[] = []
  const re = /\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$])+?)\$/g
  let last = 0
  for (const m of input.matchAll(re)) {
    const at = m.index ?? 0
    if (at > last) out.push({ kind: "text", value: input.slice(last, at) })
    out.push(m[1] !== undefined ? { kind: "block", value: m[1] } : { kind: "inline", value: m[2] })
    last = at + m[0].length
  }
  if (last < input.length) out.push({ kind: "text", value: input.slice(last) })
  return out.map((s) => (s.kind === "text" ? { ...s, value: s.value.replace(/\\\$/g, "$") } : s))
}

type Renderer = (tex: string, display: boolean) => string
let rendererPromise: Promise<Renderer> | null = null
const loadRenderer = () => (rendererPromise ??= import("./katex-render").then((m) => m.renderMath))

/**
 * Text with $...$ (inline) and $$...$$ (block) math, rendered with KaTeX.
 * KaTeX loads lazily; until then the TeX source is shown in a muted style.
 */
export function MathText({ text, className, as: Tag = "span" }: { text: string; className?: string; as?: "span" | "div" | "p" }) {
  const segments = React.useMemo(() => splitMath(text), [text])
  const hasMath = segments.some((s) => s.kind !== "text")
  const [render, setRender] = React.useState<Renderer | null>(null)

  React.useEffect(() => {
    if (!hasMath) return
    let alive = true
    loadRenderer().then((r) => alive && setRender(() => r))
    return () => {
      alive = false
    }
  }, [hasMath])

  return (
    <Tag className={cn("break-words", className)}>
      {segments.map((s, i) => {
        if (s.kind === "text") return <React.Fragment key={i}>{s.value}</React.Fragment>
        if (!render) {
          return (
            <code key={i} className={cn("font-mono text-[0.9em] text-ink-2", s.kind === "block" && "my-2 block")}>
              {s.value}
            </code>
          )
        }
        // KaTeX escapes its input and runs with trust disabled, so its HTML is safe to inject.
        return s.kind === "block" ? (
          <span key={i} className="my-2 block overflow-x-auto" dangerouslySetInnerHTML={{ __html: render(s.value, true) }} />
        ) : (
          <span key={i} dangerouslySetInnerHTML={{ __html: render(s.value, false) }} />
        )
      })}
    </Tag>
  )
}
