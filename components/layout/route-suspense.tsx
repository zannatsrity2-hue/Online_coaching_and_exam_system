import * as React from "react"
import { PageSkeleton } from "@/components/brand"

/**
 * Dynamic student routes read their id with useParams(), which is request data under
 * Cache Components. Wrapping in Suspense keeps the rest of the page prerendered.
 */
export function RouteSuspense({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense
      fallback={
        <div className="container-site py-8">
          <PageSkeleton />
        </div>
      }
    >
      {children}
    </React.Suspense>
  )
}
