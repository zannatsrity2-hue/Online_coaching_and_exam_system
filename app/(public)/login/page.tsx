import type { Metadata } from "next"
import { AuthSplit } from "@/components/auth/auth-split"
import { LoginForm } from "@/components/auth/login-form"
import { siteConfig } from "@/config/site"

export const metadata: Metadata = {
  title: "লগইন",
  description: `${siteConfig.name}-এ মোবাইল নম্বর বা ইমেইল দিয়ে লগইন করো।`,
  alternates: { canonical: "/login" },
}

export default function LoginPage() {
  return (
    <AuthSplit title="আবার স্বাগতম" lead="মোবাইল নম্বর বা ইমেইল দিয়ে লগইন করো।" panelLine="প্রতিদিনের অগ্রগতি, এক নিডলে মাপা।">
      <LoginForm />
    </AuthSplit>
  )
}
