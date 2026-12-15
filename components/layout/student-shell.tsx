"use client"

import Link from "next/link"
import {
  BookOpen,
  CircleUserRound,
  History,
  House,
  MessageCircleQuestion,
  MessagesSquare,
  NotebookPen,
  Radio,
  Trophy,
  TrendingUp,
  Video,
} from "lucide-react"
import { Logo } from "@/components/brand"
import { NotificationBell, UserMenu, type MenuLink } from "./user-menu"
import { WithPathname } from "./use-active-path"
import { cn } from "@/lib/utils"

const topNav = [
  { href: "/dashboard", label: "ড্যাশবোর্ড" },
  { href: "/subjects", label: "বিষয়" },
  { href: "/live-exams", label: "লাইভ পরীক্ষা" },
  { href: "/progress", label: "অগ্রগতি" },
  { href: "/mistakes", label: "ভুলের খাতা" },
  { href: "/leaderboard", label: "র‍্যাংক" },
]

const tabBar = [
  { href: "/dashboard", label: "হোম", icon: House },
  { href: "/subjects", label: "বিষয়", icon: BookOpen },
  { href: "/live-exams", label: "লাইভ", icon: Radio },
  { href: "/leaderboard", label: "র‍্যাংক", icon: Trophy },
  { href: "/profile", label: "প্রোফাইল", icon: CircleUserRound },
]

const menuLinks: MenuLink[] = [
  { href: "/profile", label: "প্রোফাইল ও সেটিংস", icon: CircleUserRound },
  { href: "/progress", label: "অগ্রগতি", icon: TrendingUp },
  { href: "/mistakes", label: "ভুলের খাতা", icon: NotebookPen },
  { href: "/history", label: "পরীক্ষার ইতিহাস", icon: History },
  { href: "/doubts", label: "আমার সন্দেহ", icon: MessageCircleQuestion },
  { href: "/videos", label: "ভিডিও ক্লাস", icon: Video },
  { href: "/chat", label: "ব্যাচ চ্যাট", icon: MessagesSquare },
]

/** Sections like /subjects/[id] or /chapters/[id] should keep "বিষয়" active. */
function isActive(pathname: string, href: string) {
  if (href === "/subjects") return pathname.startsWith("/subjects") || pathname.startsWith("/chapters")
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Student layout: top bar on desktop, bottom tab bar on mobile and tablet. */
export function StudentShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-btn focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        মূল অংশে যাও
      </a>
      <header className="sticky top-0 z-30 border-b border-al-2 bg-al-0/95 backdrop-blur">
        <div className="container-site flex h-16 items-center gap-6">
          <Logo href="/dashboard" />
          <nav aria-label="শিক্ষার্থী মেনু" className="hidden lg:block">
            <WithPathname render={(pathname) => (
            <ul className="flex items-center gap-1 font-heading text-[15px]">
              {topNav.map((l) => {
                const active = isActive(pathname, l.href)
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-16 items-center rounded-sm px-3 transition-colors",
                        active ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"
                      )}
                    >
                      {l.label}
                      {active && <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-orange" />}
                    </Link>
                  </li>
                )
              })}
            </ul>
            )} />
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell href="/notifications" />
            <UserMenu links={menuLinks} />
          </div>
        </div>
      </header>

      <main id="main" className="flex-1 pb-24 lg:pb-0">
        {children}
      </main>

      <nav
        aria-label="শিক্ষার্থী ট্যাব"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-al-2 bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <WithPathname render={(pathname) => (
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {tabBar.map((t) => {
            const active = isActive(pathname, t.href)
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-16 flex-col items-center justify-center gap-1 font-heading text-xs",
                    active ? "font-semibold text-ink" : "text-ink-2"
                  )}
                >
                  {active && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-[3px] rounded-b bg-orange" />}
                  <t.icon aria-hidden="true" className="size-[22px]" strokeWidth={active ? 2.25 : 1.75} />
                  {t.label}
                </Link>
              </li>
            )
          })}
        </ul>
        )} />
      </nav>
    </div>
  )
}
