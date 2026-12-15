"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/components/providers"
import { PageSkeleton } from "@/components/brand"
import { roleHome } from "@/lib/routes"
import type { Role } from "@/types/user"

function Loading() {
  return (
    <div className="container-site py-10">
      <PageSkeleton />
    </div>
  )
}

function Gate({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { status, user } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const allowKey = allow.join(",")
  // While the session is still being read (SSR, hydration) the page renders normally: it
  // fetches on the client and shows its own skeleton. Only a known mismatch swaps it out.
  const denied = status === "anonymous" || (status === "authenticated" && user !== null && !allow.includes(user.role))

  React.useEffect(() => {
    const roles = allowKey.split(",") as Role[]
    if (status === "anonymous") router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    else if (status === "authenticated" && user && !roles.includes(user.role)) router.replace(roleHome[user.role])
  }, [status, user, pathname, router, allowKey])

  return denied ? <Loading /> : <>{children}</>
}

/**
 * Client-side role gate for the mock-auth phase.
 * Anonymous → /login?next=…; wrong role → that role's own home.
 * Suspense keeps dynamic routes prerenderable (usePathname is request data there).
 * TODO(real API): also protect routes server-side (proxy.ts + auth cookie) once Django auth exists.
 */
export function RequireRole({ allow, children }: { allow: Role | Role[]; children: React.ReactNode }) {
  return (
    <React.Suspense fallback={<Loading />}>
      <Gate allow={Array.isArray(allow) ? allow : [allow]}>{children}</Gate>
    </React.Suspense>
  )
}
