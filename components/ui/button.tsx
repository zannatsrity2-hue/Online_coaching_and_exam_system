import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/*
 * Brand buttons (CLAUDE.md §3.4): min-height 46px, padding 10px 22px, weight 600, radius 8px.
 * `orange` uses 18px / 700 text because white on #ff4f00 only passes contrast as large text.
 * For small actions use `dark`, never `orange`.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-btn border border-transparent bg-clip-padding font-semibold whitespace-nowrap transition-colors duration-200 select-none active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-ink text-white hover:bg-ink-hover",
        dark: "bg-ink text-white hover:bg-ink-hover",
        orange: "bg-orange text-white text-lg font-bold hover:bg-orange-hover",
        outline:
          "border-steel bg-surface text-ink hover:border-ink-2 hover:bg-al-0 aria-expanded:bg-al-0",
        secondary: "bg-al-2 text-ink hover:bg-steel",
        ghost: "text-ink hover:bg-ink/5 aria-expanded:bg-ink/5",
        destructive: "bg-danger text-white hover:bg-danger/90",
        link: "text-orange-text underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-[46px] px-[22px] py-2.5 text-base",
        sm: "min-h-9 px-3.5 py-1.5 text-sm",
        xs: "min-h-7 px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3",
        lg: "min-h-[52px] px-7 py-3 text-lg",
        icon: "size-[46px]",
        "icon-sm": "size-9",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3",
        "icon-lg": "size-[52px]",
      },
    },
    compoundVariants: [
      // Orange text must stay large (contrast rule), whatever the size.
      { variant: "orange", size: ["sm", "xs"], className: "text-lg font-bold" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
