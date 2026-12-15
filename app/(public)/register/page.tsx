import type { Metadata } from "next"
import { AuthSplit } from "@/components/auth/auth-split"
import { RegisterForm } from "@/components/auth/register-form"
import { siteConfig } from "@/config/site"

export const metadata: Metadata = {
  title: "ফ্রি রেজিস্টার",
  description: `${siteConfig.name}-এ শিক্ষার্থী অ্যাকাউন্ট খোলো: তিন ধাপে রেজিস্ট্রেশন, তারপর অধ্যায় ধরে মডেল টেস্ট।`,
  alternates: { canonical: "/register" },
}

export default function RegisterPage() {
  return (
    <AuthSplit
      title="শিক্ষার্থী অ্যাকাউন্ট খোলো"
      lead="তিনটি ছোট ধাপ। শেষে সব তথ্য একবার দেখে নিতে পারবে।"
      panelLine="প্রথম টেস্টের পরেই দেখবে কোন অধ্যায়ে কতটা পাকা।"
      needle={0.3}
    >
      <RegisterForm />
    </AuthSplit>
  )
}
