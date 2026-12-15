import type { Role } from "@/types/user"

/** Where each role lands after login. */
export const roleHome: Record<Role, string> = {
  student: "/dashboard",
  teacher: "/teacher/dashboard",
  admin: "/admin/dashboard",
}

export const roleLabel: Record<Role, string> = {
  student: "শিক্ষার্থী",
  teacher: "শিক্ষক",
  admin: "অ্যাডমিন",
}

/** Only allow in-app relative paths as a post-login redirect target. */
export function safeNext(next: string | null | undefined, fallback: string): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback
}
