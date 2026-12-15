"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ArrowLeft } from "lucide-react"
import { Ruler } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { PasswordInput } from "./password-input"
import { siteConfig } from "@/config/site"
import { api, ApiError } from "@/lib/api"
import { toBnDigits } from "@/lib/bn"
import { password, phoneOrEmail } from "@/lib/validators"

const STEP_TITLES = ["ফোন / ইমেইল", "OTP", "নতুন পাসওয়ার্ড"]

const idSchema = z.object({ identifier: phoneOrEmail })
const otpSchema = z.object({
  otp: z
    .string()
    .trim()
    .transform((s) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))))
    .pipe(z.string().regex(/^\d{6}$/, "৬ অঙ্কের OTP লেখো")),
})
const passSchema = z
  .object({ password, confirm: z.string().min(1, "পাসওয়ার্ড আবার লেখো") })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "দুটি পাসওয়ার্ড মেলেনি", when: () => true })

const errText = (err: unknown) => (err instanceof ApiError ? err.message : "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করো।")

/** Three steps on one page: identifier → 6-digit OTP (mock) → new password, then back to login. */
export function ForgotPasswordFlow() {
  const router = useRouter()
  const [step, setStep] = React.useState(0)
  const [identifier, setIdentifier] = React.useState("")
  const [otp, setOtp] = React.useState("")
  const headingRef = React.useRef<HTMLHeadingElement>(null)

  const idForm = useForm<z.input<typeof idSchema>>({ resolver: zodResolver(idSchema), defaultValues: { identifier: "" } })
  const otpForm = useForm<z.input<typeof otpSchema>, unknown, z.output<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  })
  const passForm = useForm<z.input<typeof passSchema>>({ resolver: zodResolver(passSchema), defaultValues: { password: "", confirm: "" } })

  const [moved, setMoved] = React.useState(false)
  const goTo = (n: number) => {
    setMoved(true)
    setStep(n)
  }
  // After a step change (not on first load), move focus to the new step's heading.
  React.useEffect(() => {
    if (moved) headingRef.current?.focus()
  }, [step, moved])

  return (
    <div className="space-y-8">
      <Ruler
        size="sm"
        value={step / 2}
        majors={STEP_TITLES}
        minorPerGap={5}
        aria-label="পাসওয়ার্ড রিসেটের ধাপ"
        valueText={`ধাপ ${toBnDigits(step + 1)}, মোট ৩`}
        className="mx-4"
      />
      <h2 ref={headingRef} tabIndex={-1} className="text-h3 outline-none">
        <span className="num mr-2 text-base text-ink-2">{toBnDigits(step + 1)}/৩</span>
        {STEP_TITLES[step]}
      </h2>

      {step === 0 && (
        <form
          noValidate
          onSubmit={idForm.handleSubmit(async ({ identifier: id }) => {
            try {
              await api.auth.requestOtp(id)
              setIdentifier(id)
              toast.success("OTP পাঠানো হয়েছে")
              goTo(1)
            } catch (err) {
              idForm.setError("root", { message: errText(err) })
            }
          })}
        >
          <FieldGroup>
            <Field data-invalid={!!idForm.formState.errors.identifier}>
              <FieldLabel htmlFor="fp-id">মোবাইল নম্বর বা ইমেইল</FieldLabel>
              <Input id="fp-id" autoComplete="username" placeholder="01XXXXXXXXX" aria-invalid={!!idForm.formState.errors.identifier} {...idForm.register("identifier")} />
              <FieldDescription>এই নম্বর বা ইমেইলে ৬ অঙ্কের একটি কোড (OTP) যাবে।</FieldDescription>
              <FieldError errors={[idForm.formState.errors.identifier, idForm.formState.errors.root]} />
            </Field>
            <Button type="submit" variant="dark" disabled={idForm.formState.isSubmitting} className="w-full">
              {idForm.formState.isSubmitting ? "পাঠানো হচ্ছে…" : "OTP পাঠাও"}
            </Button>
          </FieldGroup>
        </form>
      )}

      {step === 1 && (
        <form
          noValidate
          onSubmit={otpForm.handleSubmit(async ({ otp: code }) => {
            try {
              await api.auth.verifyOtp(identifier, code)
              setOtp(code)
              goTo(2)
            } catch (err) {
              otpForm.setError("otp", { message: errText(err) })
            }
          })}
        >
          <FieldGroup>
            <Field data-invalid={!!otpForm.formState.errors.otp}>
              <FieldLabel htmlFor="fp-otp">
                <span>
                  <span className="num">{identifier}</span>-এ পাঠানো ৬ অঙ্কের OTP
                </span>
              </FieldLabel>
              <Input
                id="fp-otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                aria-invalid={!!otpForm.formState.errors.otp}
                className="num h-14 text-center text-2xl font-bold tracking-[0.6em]"
                {...otpForm.register("otp")}
              />
              {siteConfig.features.useMock && <FieldDescription>ডেমো মোড: OTP হলো 123456</FieldDescription>}
              <FieldError errors={[otpForm.formState.errors.otp]} />
            </Field>
            <div className="flex flex-wrap gap-3">
              <Button type="button" variant="outline" onClick={() => goTo(0)}>
                <ArrowLeft aria-hidden="true" />
                নম্বর বদলাও
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={async () => {
                  try {
                    await api.auth.requestOtp(identifier)
                    toast.success("নতুন OTP পাঠানো হয়েছে")
                  } catch (err) {
                    toast.error(errText(err))
                  }
                }}
              >
                আবার পাঠাও
              </Button>
              <Button type="submit" variant="dark" disabled={otpForm.formState.isSubmitting} className="ml-auto">
                {otpForm.formState.isSubmitting ? "যাচাই হচ্ছে…" : "যাচাই করো"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      )}

      {step === 2 && (
        <form
          noValidate
          onSubmit={passForm.handleSubmit(async ({ password: pw }) => {
            try {
              await api.auth.resetPassword({ identifier, otp, password: pw })
              toast.success("পাসওয়ার্ড বদলানো হয়েছে। এবার নতুন পাসওয়ার্ডে লগইন করো।")
              router.push("/login")
            } catch (err) {
              passForm.setError("root", { message: errText(err) })
            }
          })}
        >
          <FieldGroup>
            <Field data-invalid={!!passForm.formState.errors.password}>
              <FieldLabel htmlFor="fp-pass">নতুন পাসওয়ার্ড</FieldLabel>
              <PasswordInput id="fp-pass" autoComplete="new-password" aria-invalid={!!passForm.formState.errors.password} {...passForm.register("password")} />
              <FieldError errors={[passForm.formState.errors.password]} />
            </Field>
            <Field data-invalid={!!passForm.formState.errors.confirm}>
              <FieldLabel htmlFor="fp-confirm">আবার নতুন পাসওয়ার্ড</FieldLabel>
              <PasswordInput id="fp-confirm" autoComplete="new-password" aria-invalid={!!passForm.formState.errors.confirm} {...passForm.register("confirm")} />
              <FieldError errors={[passForm.formState.errors.confirm, passForm.formState.errors.root]} />
            </Field>
            <Button type="submit" variant="dark" disabled={passForm.formState.isSubmitting} className="w-full">
              {passForm.formState.isSubmitting ? "সেভ হচ্ছে…" : "পাসওয়ার্ড সেভ করো"}
            </Button>
          </FieldGroup>
        </form>
      )}

      <p className="text-center text-[15px] text-ink-2">
        মনে পড়ে গেছে?{" "}
        <Link href="/login" className="font-semibold text-orange-text hover:underline">
          লগইন করো
        </Link>
      </p>
    </div>
  )
}
