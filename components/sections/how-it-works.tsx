"use client"

import * as React from "react"
import { BookOpenText, ClipboardCheck, Wrench } from "lucide-react"
import { Ruler } from "@/components/brand"
import { bnPad } from "@/lib/bn"
import { SectionHeading } from "./section-heading"

/* ------------------------------------------------------------------ */
/* How it works: পড়ো → পরীক্ষা দাও → ভুল ঠিক করো.                        */
/* Desktop (md+, motion allowed): a sticky stage where the three cards */
/* turn on the edge of a large wheel as the page scrolls, with a ruler */
/* needle following the progress. Phones and reduced motion: a plain   */
/* vertical list whose cards fade up as they come into view.           */
/* Layout per mode lives in globals.css (.hiw*), keyed to WHEEL_QUERY. */
/* ------------------------------------------------------------------ */

const steps = [
  { icon: BookOpenText, title: "পড়ো", text: "বই থেকে একটা অধ্যায় শেষ করো। চাইলে সেই অধ্যায়ের ভিডিও ক্লাসটাও দেখে নাও।" },
  { icon: ClipboardCheck, title: "পরীক্ষা দাও", text: "অধ্যায়ের কুইক টেস্ট বা পূর্ণ টেস্ট দাও, ঘড়ি ধরে, বোর্ড পরীক্ষার মতো করে।" },
  { icon: Wrench, title: "ভুল ঠিক করো", text: "ফলাফলে দেখো কোন টপিকে দুর্বল। ব্যাখ্যা পড়ো, তারপর শুধু ভুলগুলো আবার দাও।" },
] as const

const WHEEL_QUERY = "(min-width: 48rem) and (prefers-reduced-motion: no-preference)"
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)"
const RADIUS = 700 // px, radius of the invisible wheel
const STEP_DEG = 30 // angle between two cards
const EDGE = 0.08 // scroll share at each end where the first / last card rests

/** Wheel position of card `i` at scroll progress `p` (0–1), as CSS variables. */
function wheelVars(i: number, p: number) {
  const raw = (i - p * (steps.length - 1)) * STEP_DEG
  const deg = Math.max(-STEP_DEG, Math.min(STEP_DEG, raw))
  const rad = (deg * Math.PI) / 180
  const a = Math.abs(raw)
  const opacity = a <= STEP_DEG ? 1 - (0.8 * a) / STEP_DEG : Math.max(0, 0.2 - (0.2 * (a - STEP_DEG)) / STEP_DEG)
  return {
    "--tx": `${(-RADIUS * (1 - Math.cos(rad))).toFixed(1)}px`,
    "--ty": `${(RADIUS * Math.sin(rad)).toFixed(1)}px`,
    "--rot": `${deg.toFixed(2)}deg`,
    "--op": opacity.toFixed(3),
    "--blur": `${Math.min(4, (4 * a) / STEP_DEG).toFixed(2)}px`,
    "--z": String(10 - Math.round(a / 10)),
  }
}

function subscribeWheel(onChange: () => void) {
  const mq = matchMedia(WHEEL_QUERY)
  mq.addEventListener("change", onChange)
  return () => mq.removeEventListener("change", onChange)
}

export function HowItWorks() {
  const sectionRef = React.useRef<HTMLElement>(null)
  const cardRefs = React.useRef<(HTMLLIElement | null)[]>([])
  const needleRef = React.useRef<HTMLDivElement>(null)
  const numberRef = React.useRef<HTMLSpanElement>(null)
  const wheel = React.useSyncExternalStore(
    subscribeWheel,
    () => matchMedia(WHEEL_QUERY).matches,
    () => false
  )

  // Wheel mode: scroll progress → card transforms, active card, ruler needle, big step number.
  React.useEffect(() => {
    const section = sectionRef.current
    if (!wheel || !section) return
    const needle = needleRef.current
    if (needle) needle.style.transition = "none"
    let raf = 0
    let active = -1
    const update = () => {
      raf = 0
      const total = section.offsetHeight - window.innerHeight
      const raw = total > 0 ? -section.getBoundingClientRect().top / total : 0
      const p = Math.max(0, Math.min(1, (raw - EDGE) / (1 - 2 * EDGE)))
      cardRefs.current.forEach((el, i) => {
        if (!el) return
        for (const [k, v] of Object.entries(wheelVars(i, p))) el.style.setProperty(k, v)
      })
      if (needle) needle.style.left = `${(p * 100).toFixed(2)}%`
      const now = Math.round(p * (steps.length - 1))
      if (now !== active) {
        active = now
        cardRefs.current.forEach((el, i) => el?.toggleAttribute("data-active", i === now))
        if (numberRef.current) numberRef.current.textContent = bnPad(now + 1)
      }
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (needle) needle.style.transition = ""
    }
  }, [wheel])

  // List mode with motion allowed: cards below the fold fade up as they scroll into view.
  React.useEffect(() => {
    if (wheel || matchMedia(REDUCED_QUERY).matches) return
    const cards = cardRefs.current.filter((el): el is HTMLLIElement => el !== null)
    const pending = cards.filter((el) => el.getBoundingClientRect().top > window.innerHeight)
    pending.forEach((el) => el.setAttribute("data-reveal", "pending"))
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e, order) => {
            const el = e.target as HTMLElement
            el.style.transitionDelay = `${order * 120}ms`
            el.removeAttribute("data-reveal")
            io.unobserve(el)
          })
      },
      { threshold: 0.25 }
    )
    pending.forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      pending.forEach((el) => el.removeAttribute("data-reveal"))
    }
  }, [wheel])

  return (
    <section ref={sectionRef} aria-labelledby="how-title" className="hiw">
      <div className="hiw-stage">
        <div className="container-site section-y grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <SectionHeading
              id="how-title"
              eyebrow="কীভাবে কাজ করে"
              title="তিন ধাপে প্রতিটি অধ্যায় পাকা করো"
              lead="প্রতিটি অধ্যায় একই ছন্দে এগোয়: পড়ো, যাচাই করো, তারপর দুর্বল জায়গাগুলো শক্ত করো।"
              className="mb-0 md:mb-0"
            />
            <div aria-hidden="true" className="hiw-progress mt-10">
              <span ref={numberRef} className="num block text-[64px] leading-none font-extrabold text-ink">
                {bnPad(1)}
              </span>
              <Ruler
                decorative
                value={0}
                majors={steps.map((s) => s.title)}
                minorPerGap={9}
                needleRef={needleRef}
                className="mt-6"
              />
            </div>
          </div>

          <ol className="hiw-list grid grid-cols-1 gap-5">
            {steps.map((s, i) => (
              <li
                key={s.title}
                ref={(el) => {
                  cardRefs.current[i] = el
                }}
                className="hiw-card"
                data-active={i === 0 ? "" : undefined}
                style={wheelVars(i, 0) as React.CSSProperties}
              >
                <div className="hiw-body card-brand flex gap-4 p-6 md:p-7">
                  <span className="hiw-icon flex size-12 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                    <s.icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="text-h3">
                      <span className="hiw-num num mr-2 text-base text-ink-2">{bnPad(i + 1)}</span>
                      {s.title}
                    </h3>
                    <p className="hiw-text text-[15px] text-ink-2">{s.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
