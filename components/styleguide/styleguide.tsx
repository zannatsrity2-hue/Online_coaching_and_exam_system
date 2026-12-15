"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Logo, SegTabs } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/providers"
import { roleHome, roleLabel } from "@/lib/routes"
import type { Role } from "@/types/user"
import { ColorTokens, TypeScale } from "./tokens"
import { BadgeDemo, DataDemo, FlipDemo, GearDemo, HeroLikeDemo, LogoDemo, RulerDemo, SegTabsDemo, StateDemos } from "./brand-demos"
import { ButtonDemo, ControlsDemo, DataDisplayDemo, FormDemo, OverlayDemo } from "./ui-demos"

const sections = [
  { id: "roles", title: "ডেমো রোল" },
  { id: "colors", title: "রং" },
  { id: "type", title: "টাইপোগ্রাফি" },
  { id: "buttons", title: "বাটন" },
  { id: "hero", title: "হিরো মোটিফ" },
  { id: "logo", title: "Logo" },
  { id: "segtabs", title: "SegTabs" },
  { id: "ruler", title: "Ruler" },
  { id: "flip", title: "FlipDigits" },
  { id: "badges", title: "ব্যাজ" },
  { id: "gear", title: "GearDecor" },
  { id: "states", title: "খালি / এরর / লোডিং" },
  { id: "form", title: "ফর্ম" },
  { id: "controls", title: "ইনপুট কন্ট্রোল" },
  { id: "overlays", title: "ডায়ালগ ও মেনু" },
  { id: "data", title: "টেবিল ও ট্যাব" },
  { id: "api", title: "মক API" },
] as const

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-6 space-y-4">
      <div>
        <h2 id={`${id}-h`} className="text-h3">
          {title}
        </h2>
        {note && <p className="text-sm text-ink-2">{note}</p>}
      </div>
      {children}
    </section>
  )
}

function RoleSwitcher() {
  const { user, status, demoLogin, logout } = useAuth()
  const router = useRouter()
  const [role, setRole] = React.useState<Role>("student")
  const [busy, setBusy] = React.useState(false)

  return (
    <div className="card-brand flex flex-wrap items-center gap-4 p-6">
      <SegTabs
        aria-label="ডেমো রোল"
        items={(["student", "teacher", "admin"] as const).map((r) => ({ value: r, label: roleLabel[r] }))}
        value={role}
        onValueChange={setRole}
      />
      <Button
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await demoLogin(role)
            router.push(roleHome[role])
          } catch {
            toast.error("ডেমো লগইন হয়নি")
            setBusy(false)
          }
        }}
      >
        {busy ? "লগইন হচ্ছে…" : `${roleLabel[role]} হিসেবে দেখো`}
      </Button>
      {status === "authenticated" && user && (
        <>
          <span className="text-sm text-ink-2">
            এখন লগইন: <b className="text-ink">{user.name}</b> ({roleLabel[user.role]})
          </span>
          <Button variant="outline" size="sm" onClick={logout}>
            লগআউট
          </Button>
        </>
      )}
    </div>
  )
}

/** Dev-only page showing every token and component (CLAUDE.md, Phase 0). */
export function Styleguide() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-al-2 bg-al-0">
        <div className="container-site flex flex-wrap items-center gap-4 py-4">
          <Logo />
          <span className="rounded-full bg-orange-tint px-2.5 py-0.5 font-heading text-[13px] font-semibold text-orange-text">
            স্টাইলগাইড · শুধু ডেভেলপমেন্টে
          </span>
          <Button asChild variant="ghost" size="sm" className="ml-auto">
            <Link href="/">হোম</Link>
          </Button>
        </div>
      </header>

      <div className="container-site grid flex-1 gap-10 py-10 lg:grid-cols-[200px_1fr]">
        <nav aria-label="স্টাইলগাইড সূচি" className="hidden lg:block">
          <ul className="sticky top-6 space-y-1 text-sm">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-sm py-1 text-ink-2 hover:text-ink">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main id="main" className="min-w-0 space-y-14">
          <div className="space-y-2">
            <h1 className="text-h1">স্টাইলগাইড</h1>
            <p className="max-w-2xl text-ink-2">
              হিরো থেকে নেওয়া সব টোকেন আর কম্পোনেন্ট এক জায়গায়। প্রোডাকশন বিল্ডে এই পেজ ৪০৪ দেখায়।
            </p>
          </div>

          <Section id="roles" title="ডেমো রোল" note="মক মোডে যেকোনো রোলের ড্যাশবোর্ড লেআউট দেখার জন্য। লগইন পেজ আসবে ফেজ ১-এ।">
            <RoleSwitcher />
          </Section>
          <Section id="colors" title="রং" note="কম্পোনেন্টে কখনো hex লিখবে না; এই টোকেনগুলো ব্যবহার করো।">
            <ColorTokens />
          </Section>
          <Section id="type" title="টাইপোগ্রাফি">
            <TypeScale />
          </Section>
          <Section id="buttons" title="বাটন">
            <ButtonDemo />
          </Section>
          <Section id="hero" title="হিরো মোটিফ" note="SegTabs + FlipDigits + Ruler একসাথে, মূল হিরোর মতো (2D ফলব্যাক)।">
            <HeroLikeDemo />
          </Section>
          <Section id="logo" title="Logo">
            <LogoDemo />
          </Section>
          <Section id="segtabs" title="SegTabs" note="← → Home End কি দিয়ে চলে।">
            <SegTabsDemo />
          </Section>
          <Section id="ruler" title="Ruler">
            <RulerDemo />
          </Section>
          <Section id="flip" title="FlipDigits">
            <FlipDemo />
          </Section>
          <Section id="badges" title="MasteryBadge ও StatusBadge" note="রঙের পাশাপাশি আইকন আর লেখা, যাতে শুধু রঙের উপর নির্ভর করতে না হয়।">
            <BadgeDemo />
          </Section>
          <Section id="gear" title="GearDecor">
            <GearDemo />
          </Section>
          <Section id="states" title="খালি / এরর / লোডিং">
            <StateDemos />
          </Section>
          <Section id="form" title="ফর্ম (react-hook-form + zod)">
            <FormDemo />
          </Section>
          <Section id="controls" title="ইনপুট কন্ট্রোল">
            <ControlsDemo />
          </Section>
          <Section id="overlays" title="ডায়ালগ, শিট, মেনু, টুলটিপ, টোস্ট">
            <OverlayDemo />
          </Section>
          <Section id="data" title="টেবিল, ব্যাজ, অ্যাভাটার, ট্যাব, অ্যাকর্ডিয়ন">
            <DataDisplayDemo />
          </Section>
          <Section id="api" title="মক API + React Query">
            <DataDemo />
          </Section>
        </main>
      </div>
    </div>
  )
}
