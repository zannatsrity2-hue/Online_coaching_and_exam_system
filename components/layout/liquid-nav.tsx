"use client"

import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"

type NavLink = { href: string; label: string }

/**
 * Desktop nav links with a "liquid" pill behind them (IMPROVEMENTS E3).
 * The pill glides under the hovered / keyboard-focused link: position springs with a slight
 * overshoot, width settles faster, and it squashes briefly while moving, so it stretches and
 * settles like a drop. It rests under the current page's link, or fades out if there is none.
 * Reduced motion: the pill only marks the current page and never moves; hover is a colour change.
 * All updates write CSS variables on the pill directly (no React re-render per move).
 */
export function LiquidNavLinks({ links, pathname, className }: { links: readonly NavLink[]; pathname: string; className?: string }) {
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const pillRef = React.useRef<HTMLSpanElement>(null)
  const squashTimer = React.useRef<number | undefined>(undefined)

  const currentLink = React.useCallback(
    () => wrapRef.current?.querySelector<HTMLAnchorElement>('a[aria-current="page"]') ?? null,
    []
  )

  /** Move the pill under `el` (or hide it when `el` is null). `snap` places it without animation. */
  const place = React.useCallback((el: HTMLElement | null, snap = false) => {
    const pill = pillRef.current
    if (!pill) return
    if (!el) {
      pill.style.opacity = "0"
      return
    }
    const hidden = pill.style.opacity !== "1"
    if (snap || hidden) {
      // Jump to the new spot (only the fade animates), then restore the liquid transitions.
      pill.style.transition = "opacity 200ms ease"
      pill.style.setProperty("--x", `${el.offsetLeft}px`)
      pill.style.setProperty("--w", `${el.offsetWidth}px`)
      void pill.offsetWidth
      pill.style.transition = ""
    } else {
      pill.style.setProperty("--x", `${el.offsetLeft}px`)
      pill.style.setProperty("--w", `${el.offsetWidth}px`)
      pill.style.setProperty("--sy", "0.85")
      window.clearTimeout(squashTimer.current)
      squashTimer.current = window.setTimeout(() => pill.style.setProperty("--sy", "1"), 200)
    }
    pill.style.opacity = "1"
  }, [])

  // Rest under the current page's link on load, on navigation and when the layout changes (fonts, resize).
  React.useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    place(currentLink(), true)
    const ro = new ResizeObserver(() => place(currentLink(), true))
    ro.observe(wrap)
    return () => {
      ro.disconnect()
      window.clearTimeout(squashTimer.current)
    }
  }, [pathname, place, currentLink])

  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches

  function onEnter(e: React.SyntheticEvent<HTMLAnchorElement>) {
    if (!reduced()) place(e.currentTarget)
  }
  function onFocus(e: React.FocusEvent<HTMLAnchorElement>) {
    if (e.currentTarget.matches(":focus-visible")) onEnter(e)
  }
  function onLeave() {
    if (!reduced()) place(currentLink())
  }
  function onBlur(e: React.FocusEvent<HTMLDivElement>) {
    if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) onLeave()
  }

  return (
    <div ref={wrapRef} className={cn("relative", className)} onPointerLeave={onLeave} onBlur={onBlur}>
      <span
        ref={pillRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="liquid-pill pointer-events-none absolute top-[calc(50%-19px)] left-0 h-[38px] rounded-seg bg-surface shadow-card"
      />
      <ul className="relative flex items-center font-heading text-[16px] text-ink-2">
        {links.map((l) => {
          const current = pathname === l.href
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={current ? "page" : undefined}
                onPointerEnter={onEnter}
                onFocus={onFocus}
                className={cn(
                  "block rounded-seg px-3 py-2 transition-colors duration-200 hover:text-ink",
                  current && "text-ink"
                )}
              >
                {l.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
