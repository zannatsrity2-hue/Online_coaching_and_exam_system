import type { Metadata } from "next"
import { Clock, Mail, MapPin, Phone } from "lucide-react"
import { GearDecor, Ruler } from "@/components/brand"
import { SectionHeading } from "@/components/sections/section-heading"
import { TeachersSection } from "@/components/sections/static-sections"
import { ContactForm } from "@/components/sections/contact-form"
import { siteConfig } from "@/config/site"
import { getPublicContent } from "@/lib/server/public-content"

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে ও যোগাযোগ",
  description: `${siteConfig.name} কোচিং সেন্টার কীভাবে কাজ করে, শিক্ষকগণ, ঠিকানা, ফোন, ইমেইল আর অফিস সময়।`,
  alternates: { canonical: "/about" },
  openGraph: { title: `আমাদের সম্পর্কে | ${siteConfig.name}`, url: "/about" },
}

const flow = [
  { title: "ব্যাচে ভর্তি", text: "স্তর আর পরীক্ষার বছর অনুযায়ী ব্যাচ। ব্যাচ কোড দিয়ে অ্যাকাউন্ট ব্যাচের সাথে যুক্ত হয়।" },
  { title: "ক্লাস ও বই", text: "শিক্ষকের ক্লাস আর বই থেকে অধ্যায় শেষ করা। দরকার হলে রেকর্ড করা ক্লাস আবার দেখা।" },
  { title: "অধ্যায় টেস্ট", text: "প্রতিটি অধ্যায় শেষে সাইটে কুইক টেস্ট বা পূর্ণ টেস্ট।" },
  { title: "লাইভ পরীক্ষা", text: "নির্ধারিত দিনে পুরো ব্যাচ একসাথে, একই প্রশ্নে। শেষে ব্যাচের মধ্যে র‍্যাংক।" },
  { title: "ফিডব্যাক", text: "শিক্ষকরা টপিক ধরে দুর্বলতা দেখেন, সন্দেহের উত্তর দেন, পরের ক্লাস সেভাবে সাজান।" },
]

export default async function AboutPage() {
  const { teachers } = await getPublicContent()
  const { contact } = siteConfig

  return (
    <>
      <section aria-labelledby="about-title" className="relative overflow-hidden bg-linear-to-b from-al-0 to-al">
        <GearDecor size={180} teeth={18} tone="al" spin className="absolute -top-10 right-6 hidden md:block" />
        <div className="container-site relative pt-8 pb-14 md:pb-20">
          <p className="mb-3 font-heading text-sm font-semibold text-orange-text">আমাদের সম্পর্কে</p>
          <h1 id="about-title" className="text-h1 max-w-3xl">
            পড়া কতটা হলো, সেটা <b className="font-extrabold text-orange">মেপে</b> দেখা
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] text-ink-2">
            {siteConfig.name} একটি কোচিং সেন্টারের অনলাইন পরীক্ষার জায়গা। আমাদের লক্ষ্য সহজ: প্রতিটি শিক্ষার্থী যেন জানে কোন অধ্যায়ে সে
            শক্ত আর কোথায় আরেকটু সময় দিতে হবে, আর সেই অনুযায়ী পরের দিনের পড়া ঠিক করতে পারে।
          </p>
        </div>
      </section>

      <section aria-labelledby="flow-title" className="container-site section-y">
        <SectionHeading id="flow-title" eyebrow="কোচিং কীভাবে চলে" title="ক্লাস থেকে পরীক্ষা, পরীক্ষা থেকে ফিডব্যাক" />
        <div className="hidden px-[10%] lg:block">
          <Ruler decorative value={0.5} majors={5} minorPerGap={4} />
        </div>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-4 lg:grid-cols-5">
          {flow.map((f, i) => (
            <li key={f.title} className="card-brand p-5">
              <span className="num text-sm font-semibold text-orange-text">{["০১", "০২", "০৩", "০৪", "০৫"][i]}</span>
              <h3 className="mt-1 font-heading text-lg font-bold">{f.title}</h3>
              <p className="mt-1.5 text-[15px] text-ink-2">{f.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <TeachersSection teachers={teachers} />

      <section id="contact" aria-labelledby="contact-title" className="scroll-mt-4 bg-al-2/60">
        <div className="container-site section-y">
          <SectionHeading id="contact-title" eyebrow="যোগাযোগ" title="প্রশ্ন থাকলে জানাও" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="space-y-6">
              <ul className="card-brand divide-y divide-al-2">
                <li className="flex gap-4 p-5">
                  <MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-orange-text" />
                  <div>
                    <p className="font-heading font-bold">ঠিকানা</p>
                    <p className="text-ink-2">{contact.address}</p>
                  </div>
                </li>
                <li className="flex gap-4 p-5">
                  <Phone aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-orange-text" />
                  <div>
                    <p className="font-heading font-bold">ফোন</p>
                    <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="num text-ink-2 hover:text-ink">
                      {contact.phone}
                    </a>
                  </div>
                </li>
                <li className="flex gap-4 p-5">
                  <Mail aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-orange-text" />
                  <div>
                    <p className="font-heading font-bold">ইমেইল</p>
                    <a href={`mailto:${contact.email}`} className="text-ink-2 hover:text-ink">
                      {contact.email}
                    </a>
                  </div>
                </li>
                <li className="flex gap-4 p-5">
                  <Clock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-orange-text" />
                  <div>
                    <p className="font-heading font-bold">অফিস সময়</p>
                    <p className="text-ink-2">{contact.officeHours}</p>
                  </div>
                </li>
              </ul>
              {contact.mapEmbedUrl ? (
                <iframe
                  title="কোচিং সেন্টারের ম্যাপ"
                  src={contact.mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="aspect-video w-full rounded-card border-0 shadow-card"
                />
              ) : (
                <div className="card-brand flex aspect-video flex-col items-center justify-center gap-2 text-center text-ink-2">
                  <MapPin aria-hidden="true" className="size-8 text-steel" />
                  <p className="font-heading font-semibold">Google ম্যাপ এখানে বসবে</p>
                  <p className="text-sm">config/site.ts-এ mapEmbedUrl দিলে দেখা যাবে</p>
                </div>
              )}
            </div>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  )
}
