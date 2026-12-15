import { cn } from "@/lib/utils"

/** Build the hero's gear outline (square teeth, centre hole) as an SVG path on a 100×100 box. */
function gearPath(teeth: number): string {
  const c = 50
  const r = 38 // root radius
  const R = r * 1.14 // tip radius, same ratio as the hero
  const steps = teeth * 2
  let d = ""
  for (let i = 0; i < steps; i++) {
    const a0 = (i / steps) * Math.PI * 2
    const a1 = ((i + 1) / steps) * Math.PI * 2
    const rr = i % 2 ? r : R
    const p0 = `${(c + Math.cos(a0) * rr).toFixed(2)} ${(c + Math.sin(a0) * rr).toFixed(2)}`
    const p1 = `${(c + Math.cos(a1) * rr).toFixed(2)} ${(c + Math.sin(a1) * rr).toFixed(2)}`
    d += `${i === 0 ? "M" : "L"}${p0} L${p1} `
  }
  const h = r * 0.3
  // centre hole, drawn counter-clockwise so evenodd cuts it out
  d += `Z M${c + h} ${c} A${h} ${h} 0 1 0 ${c - h} ${c} A${h} ${h} 0 1 0 ${c + h} ${c} Z`
  return d
}

const PATHS = new Map<number, string>()
const pathFor = (teeth: number) => {
  if (!PATHS.has(teeth)) PATHS.set(teeth, gearPath(teeth))
  return PATHS.get(teeth) as string
}

type GearDecorProps = {
  size?: number
  teeth?: number
  tone?: "steel" | "orange" | "ink" | "inkHover" | "al"
  /** Slow rotation; stops automatically with prefers-reduced-motion. */
  spin?: boolean
  reverse?: boolean
  className?: string
}

const TONE = { steel: "text-steel", orange: "text-orange", ink: "text-ink", inkHover: "text-ink-hover", al: "text-al-2" } as const

/** Small decorative gear for empty states and section corners. Hidden from assistive tech. */
export function GearDecor({ size = 64, teeth = 14, tone = "steel", spin = false, reverse = false, className }: GearDecorProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cn(
        TONE[tone],
        spin && "animate-gear-spin motion-reduce:animate-none",
        spin && reverse && "[animation-direction:reverse]",
        className
      )}
    >
      <path d={pathFor(teeth)} fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}
