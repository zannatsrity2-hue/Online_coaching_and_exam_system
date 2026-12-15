"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu } from "lucide-react"
import { Logo } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet"
import { useAuth } from "@/components/providers"
import { LiquidNavLinks } from "@/components/layout/liquid-nav"
import { publicNav } from "@/config/site"
import { roleHome } from "@/lib/routes"

/** Hero-style top nav: Logo, links (liquid hover pill), dark "লগইন", orange "ফ্রি রেজিস্টার" (liquid fill). */
export function PublicHeader() {
  const { status, user } = useAuth()
  const pathname = usePathname()
  const signedIn = status === "authenticated" && user

  const actions = signedIn ? (
    <Button asChild variant="dark" className="liquid">
      <Link href={roleHome[user.role]}>ড্যাশবোর্ড</Link>
    </Button>
  ) : (
    <>
      <Button asChild variant="dark" className="liquid">
        <Link href="/login">লগইন</Link>
      </Button>
      <Button asChild variant="orange" className="liquid">
        <Link href="/register">ফ্রি রেজিস্টার</Link>
      </Button>
    </>
  )

  return (
    <header className="relative z-20 bg-al-0">
      <nav aria-label="প্রধান" className="container-site flex items-center gap-6 py-5">
        <Logo size="md-lg" />
        <LiquidNavLinks links={publicNav} pathname={pathname} className="ml-auto hidden lg:block" />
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
