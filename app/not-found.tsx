import type { Metadata } from "next"
import Link from "next/link"
import { GearDecor, Logo, Ruler } from "@/components/brand"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "পৃষ্ঠাটি খুঁজে পাওয়া যায়নি",
  robots: { index: false },
}

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-linear-to-b from-al-0 via-al to-al-2">
      <header className="container-site py-5">
        <Logo />
      </header>
      <main id="main" className="container-site flex flex-1 flex-col justify-center gap-10 pb-16">
        <div className="relative max-w-2xl space-y-4">
          <GearDecor size={120} teeth={16} tone="al" spin className="absolute -top-16 right-0 hidden sm:block" />
          <p className="num text-[15px] font-semibold text-orange-text">৪০৪</p>
          <h1 className="text-h1">পৃষ্ঠাটি খুঁজে পাওয়া যায়নি</h1>
          <p className="max-w-md text-[17px] text-ink-2">
            যে ঠিকানায় এসেছো, সেটা আমাদের মাপকাঠির বাইরে। লিংকটা আরেকবার দেখে নাও, অথবা নিচের বোতাম থেকে ফিরে যাও।
          </p>
        </div>

        <div className="max-w-4xl pr-6 sm:pr-10">
          <Ruler
            value={1.04}
            offScale
            majors={["০", "২০", "৪০", "৬০", "৮০", "১০০"]}
            minorPerGap={4}
            label="তুমি এখানে"
            aria-label="পৃষ্ঠার অবস্থান"
            valueText="মাপকাঠির বাইরে"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild variant="orange">
            <Link href="/">হোমে ফিরে যাও</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">ড্যাশবোর্ড</Link>
          </Button>
        </div>
      </main>
    </div>
  )
}
