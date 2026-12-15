"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { Bell, LogOut } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/components/providers"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import { roleLabel } from "@/lib/routes"
import { cn, initials } from "@/lib/utils"

export type MenuLink = { href: string; label: string; icon: LucideIcon }

/** Bell with unread count, linking to the role's notifications page. */
export function NotificationBell({ href, tone = "dark" }: { href: string; tone?: "dark" | "light" }) {
  const { data } = useQuery({ queryKey: qk.notifications, queryFn: api.notifications.list })
  const unread = data?.filter((n) => !n.read).length ?? 0
  return (
    <Link
      href={href}
      aria-label={unread ? `নোটিফিকেশন, ${toBnDigits(unread)}টি নতুন` : "নোটিফিকেশন"}
      className={cn(
        "relative inline-flex size-11 items-center justify-center rounded-btn transition-colors",
        tone === "dark" ? "text-ink hover:bg-ink/5" : "text-white hover:bg-white/10"
      )}
    >
      <Bell aria-hidden="true" className="size-5" />
      {unread > 0 && (
        <span className="num absolute top-1.5 right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-orange-text px-1 text-[11px] font-bold text-white">
          {toBnDigits(unread > 9 ? "9+" : unread)}
        </span>
      )}
    </Link>
  )
}

/** Avatar button with the account menu. */
export function UserMenu({ links }: { links: MenuLink[] }) {
  const { user, logout } = useAuth()
  const router = useRouter()
  if (!user) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="অ্যাকাউন্ট মেনু"
        className="inline-flex size-11 items-center justify-center rounded-full"
      >
        <Avatar className="size-9">
          {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
          <AvatarFallback className="bg-ink font-heading text-sm font-bold text-white">
            {initials(user.name)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="space-y-0.5">
          <span className="block font-heading text-[15px] font-bold text-ink">{user.name}</span>
          <span className="block text-xs font-normal text-ink-2">{roleLabel[user.role]}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {links.map((l) => (
          <DropdownMenuItem key={l.href} asChild>
            <Link href={l.href} className="min-h-10 text-[15px]">
              <l.icon aria-hidden="true" />
              {l.label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-10 text-[15px]"
          onSelect={() => {
            logout()
            router.push("/")
          }}
        >
          <LogOut aria-hidden="true" />
          লগআউট
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
