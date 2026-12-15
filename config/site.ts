/**
 * Site-wide settings. Rename the brand, change contact details or hero dates here, in one place.
 * Everything marked "placeholder" must be replaced with real details before launch.
 */

/**
 * Public address of the site, for sitemap.xml, robots.txt and Open Graph links.
 * 1. NEXT_PUBLIC_SITE_URL when set (e.g. a custom domain).
 * 2. On Vercel, the project's production domain (VERCEL_PROJECT_PRODUCTION_URL, set by Vercel itself).
 * 3. Local development.
 */
function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  const url = explicit || (vercel ? `https://${vercel}` : "http://localhost:3000")
  return url.replace(/\/+$/, "")
}

export type HeroExam = {
  id: "ssc" | "hsc" | "admission"
  /** Label on the segmented control and in the headline. */
  label: string
  /** Exam start (ISO, Bangladesh time). */
  date: string
  /** When preparation starts: the left end of the hero ruler. */
  start: string
}

export const siteConfig = {
  name: "Countdown",
  /** Used in page titles and meta descriptions. */
  description:
    "SSC ও HSC শিক্ষার্থীদের জন্য অধ্যায়ভিত্তিক পরীক্ষা, নির্ভুলতার হিসাব, ভুলের খাতা আর লিডারবোর্ড।",
  url: siteUrl(),
  locale: "bn_BD",

  contact: {
    phone: "+880 1XXX-XXXXXX", // placeholder
    email: "info@example.com", // placeholder
    address: "কোচিং সেন্টারের ঠিকানা এখানে বসবে", // placeholder
    officeHours: "শনি–বৃহস্পতি, সকাল ১০টা – সন্ধ্যা ৬টা", // placeholder
    mapEmbedUrl: "", // placeholder: Google Maps embed URL
  },

  social: {
    facebook: "https://www.facebook.com/", // placeholder
    youtube: "https://www.youtube.com/", // placeholder
  },

  /**
   * Hero countdown. Sample dates carried over from the original hero; they change once the
   * education boards publish the routine.
   */
  heroExams: [
    { id: "ssc", label: "SSC ২০২৭", date: "2027-02-15T10:00:00+06:00", start: "2026-03-01T00:00:00+06:00" },
    { id: "hsc", label: "HSC ২০২৭", date: "2027-04-27T10:00:00+06:00", start: "2026-05-01T00:00:00+06:00" },
    { id: "admission", label: "ভর্তি ২০২৭", date: "2027-08-28T10:00:00+06:00", start: "2026-10-01T00:00:00+06:00" },
  ] satisfies HeroExam[],
  defaultHeroExam: "hsc" as HeroExam["id"],
  heroDatesNote: "তারিখগুলো নমুনা; বোর্ডের রুটিন প্রকাশের পর বদলাবে",

  /** Exam years offered on the registration form. */
  examYears: [2027, 2028, 2029],

  /**
   * NCTB board book covers (files in public/images/books/ssc/), by subject id; swap files here.
   * HSC subjects have no covers: their deck cards show 3D models instead.
   * bangla.jpg, english.jpg, bgs.jpg and islam.jpg are also in that folder, unused until those
   * subjects are added to the syllabus.
   */
  bookCovers: {
    "ssc-phy": "/images/books/ssc/physics.jpg",
    "ssc-chem": "/images/books/ssc/chemistry.jpg",
    "ssc-bio": "/images/books/ssc/biology.jpg",
    "ssc-hmath": "/images/books/ssc/higher-math.jpg",
    "ssc-math": "/images/books/ssc/general-math.jpg",
    "ssc-ict": "/images/books/ssc/ict.jpg",
  } as Readonly<Record<string, string>>,

  features: {
    /** Mock API on unless NEXT_PUBLIC_USE_MOCK is exactly "false". */
    useMock: process.env.NEXT_PUBLIC_USE_MOCK !== "false",
    chat: true,
    videos: true,
  },
} as const

/** Public navigation (top bar on public pages). */
export const publicNav = [
  { href: "/#subjects", label: "বিষয়" },
  { href: "/#live-exams", label: "লাইভ পরীক্ষা" },
  { href: "/#leaderboard", label: "লিডারবোর্ড" },
  { href: "/about", label: "আমাদের সম্পর্কে" },
] as const
