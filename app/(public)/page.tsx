import type { Metadata } from "next"
import { HeroCountdown } from "@/components/sections/hero/hero-countdown"
import { HowItWorks } from "@/components/sections/how-it-works"
import { LeaderboardPreview, LiveExamsSection } from "@/components/sections/live-sections"
import { SubjectsSection } from "@/components/sections/subjects-deck/subjects-deck"
import {
  CtaBand,
  FaqSection,
  FeaturesSection,
  StatsRow,
  TeachersSection,
  TestimonialsSection,
} from "@/components/sections/static-sections"
import { siteConfig } from "@/config/site"
import { getPublicContent } from "@/lib/server/public-content"

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name} — SSC ও HSC পরীক্ষার প্রস্তুতি, অধ্যায় ধরে` },
  description:
    "অধ্যায় পড়ো, টেস্ট দাও, ভুল ঠিক করো। SSC ও HSC শিক্ষার্থীদের জন্য অধ্যায়ভিত্তিক MCQ পরীক্ষা, লাইভ পরীক্ষা, নির্ভুলতার হিসাব আর লিডারবোর্ড।",
  alternates: { canonical: "/" },
  openGraph: {
    title: `${siteConfig.name} — SSC ও HSC পরীক্ষার প্রস্তুতি`,
    description: "অধ্যায় পড়ো, টেস্ট দাও, ভুল ঠিক করো। অধ্যায়ভিত্তিক MCQ, লাইভ পরীক্ষা আর লিডারবোর্ড।",
    url: "/",
  },
}

export default async function HomePage() {
  const content = await getPublicContent()
  return (
    <>
      <HeroCountdown />
      <StatsRow stats={content.stats} />
      <HowItWorks />
      <SubjectsSection />
      <LiveExamsSection />
      <FeaturesSection />
      <LeaderboardPreview />
      <TeachersSection teachers={content.teachers} />
      <TestimonialsSection testimonials={content.testimonials} />
      <FaqSection faq={content.faq} />
      <CtaBand />
    </>
  )
}
