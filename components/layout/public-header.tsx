"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu } from "lucide-react"
import { Logo } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet"
import { useAuth } from "@/components/providers"
import { publicNav } from "@/config/site"
import { roleHome } from "@/lib/routes"
import { cn } from "@/lib/utils"

/** Hero-style top nav: Logo, links, dark "লগইন", orange "ফ্রি রেজিস্টার". */
export function PublicHeader() {
  const { status, user } = useAuth()
  const pathname = usePathname()
  const signedIn = status === "authenticated" && user

  const actions = signedIn ? (
    <Button asChild variant="dark">
      <Link href={roleHome[user.role]}>ড্যাশবোর্ড</Link>
    </Button>
  ) : (
    <>
      <Button asChild variant="dark">
        <Link href="/login">লগইন</Link>
      </Button>
      <Button asChild variant="orange">
        <Link href="/register">ফ্রি রেজিস্টার</Link>
      </Button>
    </>
  )

  return (
    <header className="relative z-20 bg-al-0">
      <nav aria-label="প্রধান" className="container-site flex items-center gap-6 py-5">
        <Logo size="md-lg" />
        <ul className="ml-auto hidden items-center gap-6 font-heading text-[16px] text-ink-2 lg:flex">
          {publicNav.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
                className={cn("rounded-sm transition-colors hover:text-ink", pathname === l.href && "text-ink")}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto hidden items-center gap-3 sm:flex lg:ml-0">{actions}</div>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="ml-auto sm:ml-0 lg:hidden" aria-label="মেনু খোলো">
              <Menu aria-hidden="true" className="size-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[300px] bg-al">
            <SheetHeader>
              <SheetTitle asChild>
                <div>
                  <Logo href={null} />
                </div>
              </SheetTitle>
            </SheetHeader>
            <ul className="flex flex-col gap-1 px-4 font-heading text-lg">
              {publicNav.map((l) => (
                <li key={l.href}>
                  <SheetClose asChild>
                    <Link href={l.href} className="flex min-h-12 items-center rounded-btn px-3 hover:bg-ink/5">
                      {l.label}
                    </Link>
                  </SheetClose>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-col gap-3 p-4">{actions}</div>
          </SheetContent>
        </Sheet>
      </nav>
    </header>
  )
}
