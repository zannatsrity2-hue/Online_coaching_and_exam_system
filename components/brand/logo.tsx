import Link from "next/link"
import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"

/** `md-lg` = `md` on phones, `lg` from `sm:` up (used by the public header). */
type LogoSize = "sm" | "md" | "lg" | "md-lg"

type LogoProps = {
  /** `dark` = ink mark on light backgrounds, `light` = white mark on ink (sidebars, CTA band). */
  tone?: "dark" | "light"
  size?: LogoSize
  href?: string | null
  className?: string
}

/** Class lookup per size. Written out in full so Tailwind can see every class. */
const sizes: Record<LogoSize, { mark: string; hand: string; text: string }> = {
  sm: { mark: "size-[18px] border-[3px]", hand: "h-1.5 w-0.5", text: "gap-2 text-lg" },
  md: { mark: "size-[22px] border-4", hand: "h-2 w-0.5", text: "gap-2 text-[22px]" },
  lg: { mark: "size-[28px] border-[5px]", hand: "h-2.5 w-[3px]", text: "gap-2.5 text-[28px]" },
  "md-lg": {
    mark: "size-[22px] border-4 sm:size-[28px] sm:border-[5px]",
    hand: "h-2 w-0.5 sm:h-2.5 sm:w-[3px]",
    text: "gap-2 text-[22px] sm:gap-2.5 sm:text-[28px]",
  },
}

/** The hero's ring-with-orange-hand mark. Decorative: the name next to it is the accessible label. */
export function LogoMark({ tone = "dark", size = "md", className }: Omit<LogoProps, "href">) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-block shrink-0 rounded-full",
        sizes[size].mark,
        tone === "dark" ? "border-ink" : "border-white",
        className
      )}
    >
      <span
        className={cn(
          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full rounded-full bg-orange",
          sizes[size].hand
        )}
      />
    </span>
  )
}

export function Logo({ tone = "dark", size = "md", href = "/", className }: LogoProps) {
  const content = (
    <>
      <LogoMark tone={tone} size={size} />
      <span>{siteConfig.name}</span>
    </>
  )
  const classes = cn(
    "inline-flex items-center font-heading font-extrabold leading-none",
    sizes[size].text,
    tone === "dark" ? "text-ink" : "text-white",
    className
  )
  if (href === null) return <span className={classes}>{content}</span>
  return (
    <Link href={href} className={cn(classes, "rounded-btn")} aria-label={`${siteConfig.name} — হোম`}>
      {content}
    </Link>
  )
}
