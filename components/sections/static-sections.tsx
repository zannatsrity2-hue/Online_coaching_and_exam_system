import Link from "next/link"
import { ArrowRight, BookOpenText, Check, ClipboardCheck, Play, Quote, Wrench, X } from "lucide-react"
import { CountUp, CountUpGroup, CountUpNeedle, GearDecor, MasteryBadge, Ruler } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { SectionHeading } from "./section-heading"
import { initials } from "@/lib/utils"
import type { FaqItem, HomeStat, Teacher, Testimonial } from "@/types/site"

/* ------------------------------------------------------------------ */
/* Stats row: three large numbers over a ruler line (hidden if empty).  */
/* Numbers count up and an orange needle crosses the ruler on first view. */
/* ------------------------------------------------------------------ */
export function StatsRow({ stats }: { stats: HomeStat[] }) {
  if (!stats.length) return null
  return (
    <section aria-label="সংখ্যায় আমরা" className="container-site pt-14 md:pt-20">
      <CountUpGroup>
        <dl className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.id} className="flex flex-col-reverse gap-3">
              <dt className="font-heading text-[17px] text-ink-2">{s.label}</dt>
              <dd className="num text-[clamp(40px,6vw,64px)] leading-none font-extrabold text-ink">
                <CountUp value={s.value} />
              </dd>
            </div>
          ))}
        </dl>
        <div
          aria-hidden="true"
          className="relative mt-6 h-3 border-t-2 border-ink bg-[repeating-linear-gradient(to_right,var(--color-ink)_0_1px,transparent_1px_24px)]"
        >
          <CountUpNeedle />
        </div>
      </CountUpGroup>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* How it works: পড়ো → পরীক্ষা দাও → ভুল ঠিক করো on one ruler.          */
/* ------------------------------------------------------------------ */
const steps = [
  { icon: BookOpenText, title: "পড়ো", text: "বই থেকে একটা অধ্যায় শেষ করো। চাইলে সেই অধ্যায়ের ভিডিও ক্লাসটাও দেখে নাও।" },
  { icon: ClipboardCheck, title: "পরীক্ষা দাও", text: "অধ্যায়ের কুইক টেস্ট বা পূর্ণ টেস্ট দাও, ঘড়ি ধরে, বোর্ড পরীক্ষার মতো করে।" },
  { icon: Wrench, title: "ভুল ঠিক করো", text: "ফলাফলে দেখো কোন টপিকে দুর্বল। ব্যাখ্যা পড়ো, তারপর শুধু ভুলগুলো আবার দাও।" },
]

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="container-site section-y">
      <SectionHeading id="how-title" eyebrow="কীভাবে কাজ করে" title="তিন ধাপে প্রতিটি অধ্যায় পাকা করো" />
      <div className="hidden px-[12%] md:block">
        <Ruler decorative value={0.5} majors={3} minorPerGap={9} />
      </div>
      <ol className="grid gap-6 md:mt-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="card-brand flex gap-4 p-6 md:flex-col md:text-center md:items-center">
            <span
              className={
                i === 1
                  ? "flex size-12 shrink-0 items-center justify-center rounded-full bg-orange text-white"
                  : "flex size-12 shrink-0 items-center justify-center rounded-full bg-ink text-white"
              }
            >
              <s.icon aria-hidden="true" className="size-5" />
            </span>
            <div className="space-y-1.5">
              <h3 className="text-h3">
                <span className="num mr-2 text-base text-ink-2">{["০১", "০২", "০৩"][i]}</span>
                {s.title}
              </h3>
              <p className="text-[15px] text-ink-2">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Features: each card has a small illustration built from brand parts. */
/* ------------------------------------------------------------------ */
function Illustration({ children }: { children: React.ReactNode }) {
  return (
    <div aria-hidden="true" className="flex h-40 flex-col justify-center gap-3 rounded-[10px] bg-al-0 p-5 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
      {children}
    </div>
  )
}

export function FeaturesSection() {
  return (
    <section aria-labelledby="features-title" className="container-site section-y">
      <SectionHeading
        id="features-title"
        eyebrow="যা যা পাবে"
        title="শুধু নম্বর না, কোথায় আটকাচ্ছো সেটাও দেখবে"
        lead="প্রতিটি পরীক্ষার পর অধ্যায় আর টপিক ধরে হিসাব জমা হয়, যাতে পরের পড়াটা ঠিক জায়গায় দিতে পারো।"
      />
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <li className="card-brand card-hover flex flex-col gap-4 p-5">
          <Illustration>
            <div className="flex items-center justify-between text-sm">
              <span className="font-heading font-semibold">গতি</span>
              <MasteryBadge level="average" />
            </div>
            <Ruler decorative size="sm" value={0.72} majors={5} minorPerGap={2} label="৭২%" />
          </Illustration>
          <div className="space-y-1.5">
            <h3 className="text-h3">নির্ভুলতা ট্র্যাকার</h3>
            <p className="text-[15px] text-ink-2">বিষয় থেকে অধ্যায়, অধ্যায় থেকে টপিক: কোথায় কত শতাংশ ঠিক হচ্ছে, এক নজরে।</p>
          </div>
        </li>
        <li className="card-brand card-hover flex flex-col gap-4 p-5">
          <Illustration>
            <div className="flex items-center gap-2 rounded-btn bg-danger-tint px-3 py-2 text-sm text-danger">
              <X className="size-4 shrink-0" /> <span className="font-semibold">ভুল</span>
              <span className="ml-auto h-2 w-16 rounded-full bg-danger/25" />
            </div>
            <div className="flex items-center gap-2 rounded-btn bg-success-tint px-3 py-2 text-sm text-success">
              <Check className="size-4 shrink-0" /> <span className="font-semibold">আবার দিয়ে সঠিক</span>
              <span className="ml-auto h-2 w-10 rounded-full bg-success/25" />
            </div>
          </Illustration>
          <div className="space-y-1.5">
            <h3 className="text-h3">ভুলের খাতা</h3>
            <p className="text-[15px] text-ink-2">সব ভুল প্রশ্ন অধ্যায় ধরে জমা থাকে। শুধু ভুলগুলো দিয়ে আবার পরীক্ষা দাও।</p>
          </div>
        </li>
        <li className="card-brand card-hover flex flex-col gap-4 p-5">
          <Illustration>
            <div className="w-4/5 rounded-[10px] rounded-bl-sm bg-surface px-3 py-2 text-sm shadow-card">এখানে ১/২ কেন এলো?</div>
            <div className="ml-auto w-4/5 rounded-[10px] rounded-br-sm bg-ink px-3 py-2 text-sm text-white">
              <span className="mb-1 inline-block rounded-full bg-orange-tint px-1.5 text-[11px] font-semibold text-orange-text">শিক্ষক</span>
              <span className="block h-2 w-full rounded-full bg-white/25" />
            </div>
          </Illustration>
          <div className="space-y-1.5">
            <h3 className="text-h3">সন্দেহ সমাধান</h3>
            <p className="text-[15px] text-ink-2">যে প্রশ্ন বুঝোনি, ফলাফল পেজ থেকেই শিক্ষককে জিজ্ঞেস করো।</p>
          </div>
        </li>
        <li className="card-brand card-hover flex flex-col gap-4 p-5">
          <Illustration>
            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-btn bg-ink">
              <span className="flex size-10 items-center justify-center rounded-full bg-orange text-white">
                <Play className="ml-0.5 size-4" fill="currentColor" />
              </span>
              <span className="absolute inset-x-3 bottom-2 h-1 rounded-full bg-white/20">
                <span className="block h-full w-2/5 rounded-full bg-orange" />
              </span>
            </div>
          </Illustration>
          <div className="space-y-1.5">
            <h3 className="text-h3">ভিডিও ক্লাস</h3>
            <p className="text-[15px] text-ink-2">অধ্যায় ধরে সাজানো ক্লাস। দেখা শেষ হলে পাশেই সেই অধ্যায়ের টেস্ট।</p>
          </div>
        </li>
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Teachers (hidden if empty)                                          */
/* ------------------------------------------------------------------ */
export function TeachersSection({ teachers }: { teachers: Teacher[] }) {
  if (!teachers.length) return null
  return (
    <section id="teachers" aria-labelledby="teachers-title" className="scroll-mt-4">
      <div className="container-site section-y">
        <SectionHeading id="teachers-title" eyebrow="শিক্ষকগণ" title="যাঁরা প্রশ্ন বানান, উত্তরও দেন" />
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {teachers.map((t) => (
            <li key={t.id} className="card-brand flex items-center gap-4 p-5">
              <span
                aria-hidden="true"
                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-ink font-heading text-lg font-bold text-white"
              >
                {initials(t.name)}
              </span>
              <div className="min-w-0">
                <h3 className="truncate font-heading text-lg font-bold">{t.name}</h3>
                <p className="text-sm font-semibold text-orange-text">{t.subject}</p>
                <p className="truncate text-sm text-ink-2">{t.institution}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Testimonials (hidden until real ones exist)                         */
/* ------------------------------------------------------------------ */
export function TestimonialsSection({ testimonials }: { testimonials: Testimonial[] }) {
  if (!testimonials.length) return null
  return (
    <section aria-labelledby="testimonials-title" className="container-site section-y">
      <SectionHeading id="testimonials-title" eyebrow="শিক্ষার্থীদের কথা" title="যারা নিয়মিত পরীক্ষা দিচ্ছে" />
      <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((t) => (
          <li key={t.id}>
            <figure className="card-brand flex h-full flex-col gap-4 p-6">
              <Quote aria-hidden="true" className="size-6 text-orange" />
              <blockquote className="flex-1 text-[16px]">{t.quote}</blockquote>
              <figcaption>
                <span className="block font-heading font-bold">{t.name}</span>
                <span className="text-sm text-ink-2">{t.school}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                 */
/* ------------------------------------------------------------------ */
export function FaqSection({ faq }: { faq: FaqItem[] }) {
  if (!faq.length) return null
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  }
  return (
    <section id="faq" aria-labelledby="faq-title" className="container-site section-y scroll-mt-4">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading
          id="faq-title"
          eyebrow="প্রশ্নোত্তর"
          title="যা প্রায়ই জানতে চাও"
          lead={
            <>
              উত্তর না পেলে{" "}
              <Link href="/about#contact" className="font-semibold text-orange-text underline underline-offset-4">
                যোগাযোগ করো
              </Link>
              ।
            </>
          }
          className="lg:mb-0 lg:block"
        />
        <div className="card-brand px-6 py-2">
          <Accordion type="single" collapsible>
            {faq.map((f) => (
              <AccordionItem key={f.id} value={f.id}>
                <AccordionTrigger>{f.question}</AccordionTrigger>
                <AccordionContent>{f.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Final CTA band                                                      */
/* ------------------------------------------------------------------ */
export function CtaBand() {
  return (
    <section aria-labelledby="cta-title" className="relative overflow-hidden bg-ink">
      <GearDecor size={220} teeth={20} tone="inkHover" className="absolute -top-16 -right-16" spin />
      <GearDecor size={90} teeth={12} tone="orange" className="absolute top-24 right-36 hidden opacity-90 md:block" spin reverse />
      <div className="container-site relative section-y">
        <div className="max-w-2xl space-y-5">
          <h2 id="cta-title" className="text-h2 text-white">
            আজকের অধ্যায়টা আজই মেপে ফেলো
          </h2>
          <p className="text-[17px] text-white/75">রেজিস্টার করো, একটা অধ্যায় বেছে নাও, আর প্রথম মডেল টেস্টটা দিয়ে দেখো কোথায় দাঁড়িয়ে আছো।</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild variant="orange">
              <Link href="/register">
                ফ্রি মডেল টেস্ট দাও <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="border-white/30 bg-transparent text-white hover:border-white hover:bg-white/10">
              <Link href="/login">লগইন</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
