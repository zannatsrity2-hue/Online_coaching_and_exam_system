import type { Metadata } from "next"
import { UsersManageView } from "@/components/admin/users-manage"
import { RouteSuspense } from "@/components/layout/route-suspense"

export const metadata: Metadata = { title: "ব্যবহারকারী" }

export default function AdminUsersPage() {
  return (
    <RouteSuspense>
      <UsersManageView />
    </RouteSuspense>
  )
}
