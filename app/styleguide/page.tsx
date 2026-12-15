import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Styleguide } from "@/components/styleguide/styleguide"

export const metadata: Metadata = {
  title: "স্টাইলগাইড",
  robots: { index: false, follow: false },
}

/** Dev-only catalogue of every token and component. Returns 404 in production builds. */
export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <Styleguide />
}
