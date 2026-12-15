import Link from "next/link"
import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"

type LogoProps = {
  /** `dark` = ink mark on light backgrounds, `light` = white mark on ink (sidebars, CTA band). */
  tone?: "dark" | "light"
  size?: "sm" | "md"
  href?: string | null
  className?: string
}

/** The hero's ring-with-orange-hand mark. Decorative: the name next to it is the accessible label. */
export function LogoMark({ tone = "dark", size = "md", className }: Omit<LogoProps, "href">) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-block shrink-0 rounded-full",
        size === "md" ? "size-[22px] border-4" : "size-[18px] border-[3px]",
        tone === "dark" ? "border-ink" : "border-white",
        className
      )}
    >
      <span
        className={cn(
          "absolute top-1/2 left-1/2 w-0.5 -translate-x-1/2 -translate-y-full rounded-full bg-orange",
          size === "md" ? "h-2" : "h-1.5"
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
    "inline-flex items-center gap-2 font-heading font-extrabold leading-none",
    size === "md" ? "text-[22px]" : "text-lg",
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
