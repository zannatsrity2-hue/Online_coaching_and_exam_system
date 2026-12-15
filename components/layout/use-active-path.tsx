"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

/**
 * Renders `render(pathname)` with the live pathname, inside Suspense.
 * During prerender of dynamic routes the fallback renders with an empty pathname (no active item),
 * then the real one streams in.
 */
export function WithPathname({ render }: { render: (pathname: string) => React.ReactNode }) {
  return (
    <React.Suspense fallback={render("")}>
      <Live render={render} />
    </React.Suspense>
  )
}

function Live({ render }: { render: (pathname: string) => React.ReactNode }) {
  const pathname = usePathname()
  return <>{render(pathname)}</>
}
