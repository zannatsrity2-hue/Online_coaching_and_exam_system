/** Public home-page content managed in admin "Site settings". Lists may be empty: sections then hide. */
export type Teacher = { id: string; name: string; subject: string; institution: string; photoUrl?: string }
export type Testimonial = { id: string; quote: string; name: string; school: string }
export type FaqItem = { id: string; question: string; answer: string }
export type HomeStat = { id: string; value: string; label: string }

export type PublicContent = {
  stats: HomeStat[]
  teachers: Teacher[]
  testimonials: Testimonial[]
  faq: FaqItem[]
}

export type ContactInput = { name: string; phone: string; message: string }
