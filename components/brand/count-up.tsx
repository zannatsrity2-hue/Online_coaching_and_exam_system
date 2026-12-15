"use client"

import * as React from "react"
import { bnNumber, fromBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"

const DURATION_MS = 1400
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3
const IN_VIEW = { threshold: 0.4 }

/** "১,০০০+" → { n: 1000, suffix: "+" }. Returns null for text, zero ("০০০+") or anything else unparsable. */
export function parseStat(value: string): { n: number; suffix: string } | null {
  const m = /^(\d[\d,]*)(\D*)$/.exec(fromBnDigits(value.trim()))
  if (!m) return null
  const n = Number(m[1].replace(/,/g, ""))
  return Number.isFinite(n) && n > 0 ? { n, suffix: m[2] } : null
}

const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** Shared "start" signal, so the numbers and the needle of one row begin together. */
const GroupContext = React.createContext<boolean | null>(null)

/**
 * Wraps a row of `CountUp`s (and an optional `CountUpNeedle`) so they all start when the row is
 * 40% in view. Renders a plain div.
 */
export function CountUpGroup({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [started, setStarted] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      setStarted(true)
      io.disconnect()
    }, IN_VIEW)
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <GroupContext.Provider value={started}>
      <div ref={ref} className={className}>
        {children}
      </div>
    </GroupContext.Provider>
  )
}

/**
 * A stat like "১,০০০+" that counts up from ০ in Bangla digits (ease-out, 1.4 s) the first time it
 * comes into view, once per page load. Inside a `CountUpGroup` it starts with the group; on its own
 * it watches itself. The final value is server-rendered and kept in an sr-only span; the animated
 * digits are aria-hidden and sit over an invisible copy of the final value, so the width never jumps.
 * Unparsable values (e.g. "০০০+") and reduced motion show the value as is.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const group = React.useContext(GroupContext)
  const wrapRef = React.useRef<HTMLSpanElement>(null)
  const textRef = React.useRef<HTMLSpanElement>(null)
  const ready = React.useRef(false)
  const done = React.useRef(false)
  const parsed = React.useMemo(() => parseStat(value), [value])

  // Decide once on the client; show ০ until the count starts (the server HTML keeps the final value).
  React.useEffect(() => {
    ready.current = parsed !== null && !prefersReducedMotion() && !done.current
    if (ready.current && textRef.current) textRef.current.textContent = `${bnNumber(0)}${parsed?.suffix ?? ""}`
  }, [parsed])

  React.useEffect(() => {
    const el = textRef.current
    const wrap = wrapRef.current
    if (!el || !wrap || !parsed || group === false) return
    let raf = 0
    const run = () => {
      if (!ready.current) return
      ready.current = false
      let t0: number | null = null
      const tick = (now: number) => {
        t0 ??= now
        const t = Math.min(1, (now - t0) / DURATION_MS)
        el.textContent = t < 1 ? `${bnNumber(Math.round(parsed.n * easeOutCubic(t)))}${parsed.suffix}` : value
        if (t < 1) raf = requestAnimationFrame(tick)
        else done.current = true
      }
      raf = requestAnimationFrame(tick)
    }
    let io: IntersectionObserver | undefined
    if (group === true) run()
    else {
      io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io?.disconnect()
        run()
      }, IN_VIEW)
      io.observe(wrap)
    }
    return () => {
      io?.disconnect()
      cancelAnimationFrame(raf)
      el.textContent = value
    }
  }, [group, parsed, value])

  return (
    <span ref={wrapRef} className={cn("relative inline-block tabular-nums", className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="invisible">
        {value}
      </span>
      <span ref={textRef} aria-hidden="true" className="absolute inset-y-0 left-0 whitespace-nowrap">
        {value}
      </span>
    </span>
  )
}

/**
 * Orange needle that slides along a ruler line from left to right while its `CountUpGroup` counts
 * up (same 1.4 s ease-out). Place it inside a `relative` ruler element within the group.
 * Server HTML and reduced motion show it at the right end.
 */
export function CountUpNeedle() {
  const started = React.useContext(GroupContext)
  const ref = React.useRef<HTMLSpanElement>(null)
  const armed = React.useRef(false)

  // Park the needle at the left end (no transition) until the group starts.
  React.useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    armed.current = true
    el.style.transition = "none"
    el.style.translate = "-100% 0"
  }, [])

  React.useEffect(() => {
    const el = ref.current
    if (!started || !el || !armed.current) return
    armed.current = false
    void el.offsetWidth
    el.style.transition = `translate ${DURATION_MS}ms cubic-bezier(0.33, 1, 0.68, 1)`
    el.style.translate = "0 0"
  }, [started])

  return (
    <span ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0">
      <span className="absolute -top-2 right-0 h-[26px] w-0.5 translate-x-1/2 bg-orange">
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-orange" />
      </span>
    </span>
  )
}
