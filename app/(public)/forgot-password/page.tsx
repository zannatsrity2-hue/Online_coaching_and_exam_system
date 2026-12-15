import type { Metadata } from "next"
import { AuthSplit } from "@/components/auth/auth-split"
import { ForgotPasswordFlow } from "@/components/auth/forgot-password-flow"

export const metadata: Metadata = {
  title: "পাসওয়ার্ড রিসেট",
  description: "OTP যাচাই করে নতুন পাসওয়ার্ড সেট করো।",
  robots: { index: false },
}

export default function ForgotPasswordPage() {
  return (
    <AuthSplit title="পাসওয়ার্ড ভুলে গেছো?" lead="তিন ধাপে নতুন পাসওয়ার্ড সেট করো।" panelLine="চিন্তা নেই, কয়েক ধাপেই নতুন পাসওয়ার্ড।" needle={0.85}>
      <ForgotPasswordFlow />
    </AuthSplit>
  )
}
