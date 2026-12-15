"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Menu, Search, CircleUserRound } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Logo } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { NotificationBell, UserMenu } from "./user-menu"
import { WithPathname } from "./use-active-path"
import { cn } from "@/lib/utils"

export type SideNavItem = { href: string; label: string; icon: LucideIcon }

type DashboardShellProps = {
  /** Shown under the logo, e.g. "শিক্ষক প্যানেল". */
  panelLabel: string
  homeHref: string
  nav: SideNavItem[]
  /** Admins have no notifications page: omit to hide the bell. */
  notificationsHref?: string
  profileHref: string
  searchPlaceholder: string
  /** List page the top-bar search opens, filtered with ?q= (e.g. the question bank). */
  searchHref: string
  children: React.ReactNode
}

function SideNav({ nav, pathname, onNavigate }: { nav: SideNavItem[]; pathname: string; onNavigate?: () => void }) {
  return (
    <ul className="flex flex-col gap-1 px-3">
      {nav.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-11 items-center gap-3 rounded-btn px-3 font-heading text-[15px] transition-colors",
                active ? "bg-ink-hover font-semibold text-white" : "text-white/75 hover:bg-white/5 hover:text-white"
              )}
            >
              {active && <span aria-hidden="true" className="absolute top-2 bottom-2 -left-3 w-1 rounded-r bg-orange" />}
              <item.icon aria-hidden="true" className="size-[18px] shrink-0" />
              {item.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Teacher and Admin layout: ink sidebar + `al` content + top bar with search and avatar. */
export function DashboardShell({
  panelLabel,
  homeHref,
  nav,
  notificationsHref,
  profileHref,
  searchPlaceholder,
  searchHref,
  children,
}: DashboardShellProps) {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()
  const onSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim()
    router.push(q ? searchHref + "?q=" + encodeURIComponent(q) : searchHref)
  }

  const brand = (
    <div className="px-6 pt-6 pb-5">
      <Logo tone="light" href={homeHref} />
      <p className="mt-2 font-heading text-[13px] text-white/60">{panelLabel}</p>
    </div>
  )

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-btn focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        মূল অংশে যাও
      </a>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto bg-ink lg:flex">
        {brand}
        <nav aria-label={panelLabel} className="pb-6">
          <WithPathname render={(pathname) => <SideNav nav={nav} pathname={pathname} />} />
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-al-2 bg-al-0/95 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="মেনু খোলো">
                  <Menu aria-hidden="true" className="size-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 border-0 bg-ink p-0 text-white [&_[data-slot=sheet-close]]:text-white">
                <SheetTitle className="sr-only">{panelLabel}</SheetTitle>
                {brand}
                <nav aria-label={panelLabel}>
                  <WithPathname render={(pathname) => <SideNav nav={nav} pathname={pathname} onNavigate={() => setOpen(false)} />} />
                </nav>
              </SheetContent>
            </Sheet>

            <form role="search" className="relative hidden max-w-md flex-1 sm:block" onSubmit={onSearch}>
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2" />
              <label htmlFor="panel-search" className="sr-only">
                {searchPlaceholder}
              </label>
              <Input id="panel-search" name="q" type="search" enterKeyHint="search" placeholder={searchPlaceholder} className="h-10 pl-9" />
            </form>

            <div className="ml-auto flex items-center gap-1">
              {notificationsHref && <NotificationBell href={notificationsHref} />}
              <UserMenu links={[{ href: profileHref, label: "প্রোফাইল ও সেটিংস", icon: CircleUserRound }]} />
            </div>
          </div>
        </header>
        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
