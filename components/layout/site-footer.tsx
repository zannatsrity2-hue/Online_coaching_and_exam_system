import Link from "next/link"
import { Mail, MapPin, Phone } from "lucide-react"
import { Logo } from "@/components/brand"
import { siteConfig } from "@/config/site"
import { toBnDigits } from "@/lib/bn"
import { FacebookIcon, YoutubeIcon } from "./social-icons"

const groups = [
  {
    title: "শিক্ষার্থীদের জন্য",
    links: [
      { href: "/#subjects", label: "বিষয়ভিত্তিক টেস্ট" },
      { href: "/#live-exams", label: "লাইভ পরীক্ষা" },
      { href: "/#leaderboard", label: "লিডারবোর্ড" },
      { href: "/register", label: "ফ্রি রেজিস্টার" },
    ],
  },
  {
    title: "প্রতিষ্ঠান",
    links: [
      { href: "/about", label: "আমাদের সম্পর্কে" },
      { href: "/#teachers", label: "শিক্ষকগণ" },
      { href: "/#faq", label: "প্রশ্নোত্তর" },
      { href: "/about#contact", label: "যোগাযোগ" },
    ],
  },
]

/** Cached so the footer stays prerenderable under Cache Components. */
async function CopyrightYear() {
  "use cache"
  return toBnDigits(new Date().getFullYear())
}

export function SiteFooter() {
  const { contact, social } = siteConfig
  return (
    <footer className="border-t border-white/10 bg-ink text-white/80">
      <div className="container-site grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div className="space-y-4">
          <Logo tone="light" />
          <p className="max-w-xs text-[15px] leading-relaxed">{siteConfig.description}</p>
          <div className="flex gap-2">
            <a
              href={social.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook পেজ"
              className="inline-flex size-11 items-center justify-center rounded-btn bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <FacebookIcon className="size-5" />
            </a>
            <a
              href={social.youtube}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube চ্যানেল"
              className="inline-flex size-11 items-center justify-center rounded-btn bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <YoutubeIcon className="size-5" />
            </a>
          </div>
        </div>

        {groups.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <h2 className="mb-3 font-heading text-base font-bold text-white">{g.title}</h2>
            <ul className="space-y-1">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center rounded-sm text-[15px] hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="mb-3 font-heading text-base font-bold text-white">যোগাযোগ</h2>
          <ul className="space-y-3 text-[15px]">
            <li className="flex gap-2.5">
              <Phone aria-hidden="true" className="mt-1 size-4 shrink-0 text-peach" />
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="num hover:text-white">
                {contact.phone}
              </a>
            </li>
            <li className="flex gap-2.5">
              <Mail aria-hidden="true" className="mt-1 size-4 shrink-0 text-peach" />
              <a href={`mailto:${contact.email}`} className="hover:text-white">
                {contact.email}
              </a>
            </li>
            <li className="flex gap-2.5">
              <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0 text-peach" />
              <span>{contact.address}</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-site py-5 text-sm text-white/70">
          © <CopyrightYear /> {siteConfig.name}। সর্বস্বত্ব সংরক্ষিত।
        </p>
      </div>
    </footer>
  )
}
