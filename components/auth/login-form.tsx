"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { LogIn } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { useAuth } from "@/components/providers"
import { PasswordInput } from "./password-input"
import { siteConfig } from "@/config/site"
import { ApiError } from "@/lib/api"
import { roleHome, roleLabel, safeNext } from "@/lib/routes"
import { phoneOrEmail } from "@/lib/validators"
import type { Role } from "@/types/user"

const schema = z.object({
  identifier: phoneOrEmail,
  password: z.string().min(1, "পাসওয়ার্ড লিখতে হবে"),
})
type LoginValues = z.infer<typeof schema>

/** Read ?next= without useSearchParams, so the page stays fully prerendered. */
function nextParam(): string | null {
  return typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("next")
}

export function LoginForm() {
  const { status, user, login, demoLogin } = useAuth()
  const router = useRouter()
  const [demoBusy, setDemoBusy] = React.useState<Role | null>(null)
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: "", password: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })
  const { errors, isSubmitting } = form.formState

  const go = (role: Role) => router.replace(safeNext(nextParam(), roleHome[role]))

  if (status === "authenticated" && user) {
    return (
      <div className="space-y-4 rounded-card bg-al-0 p-5 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
        <p>
          তুমি <b>{user.name}</b> ({roleLabel[user.role]}) হিসেবে লগইন করা আছো।
        </p>
        <Button asChild>
          <Link href={roleHome[user.role]}>ড্যাশবোর্ডে যাও</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <form
        noValidate
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const u = await login(values)
            toast.success("লগইন হয়েছে")
            go(u.role)
          } catch (err) {
            const message = err instanceof ApiError ? err.message : "লগইন করা যায়নি। আবার চেষ্টা করো।"
            form.setError("root", { message })
          }
        })}
      >
        <FieldGroup>
          <Field data-invalid={!!errors.identifier}>
            <FieldLabel htmlFor="login-id">মোবাইল নম্বর বা ইমেইল</FieldLabel>
            <Input
              id="login-id"
              autoComplete="username"
              inputMode="email"
              placeholder="01XXXXXXXXX"
              aria-invalid={!!errors.identifier}
              {...form.register("identifier")}
            />
            <FieldError errors={[errors.identifier]} />
          </Field>
          <Field data-invalid={!!errors.password}>
            <div className="flex items-center justify-between gap-3">
              <FieldLabel htmlFor="login-pass">পাসওয়ার্ড</FieldLabel>
              <Link href="/forgot-password" className="rounded-sm text-sm font-semibold text-orange-text hover:underline">
                পাসওয়ার্ড ভুলে গেছো?
              </Link>
            </div>
            <PasswordInput id="login-pass" autoComplete="current-password" aria-invalid={!!errors.password} {...form.register("password")} />
            <FieldError errors={[errors.password]} />
          </Field>
          {errors.root && (
            <p role="alert" className="rounded-btn bg-danger-tint px-3 py-2 text-sm text-danger">
              {errors.root.message}
            </p>
          )}
          <Button type="submit" variant="dark" disabled={isSubmitting} className="w-full">
            <LogIn aria-hidden="true" />
            {isSubmitting ? "লগইন হচ্ছে…" : "লগইন"}
          </Button>
          <p className="text-center text-[15px] text-ink-2">
            অ্যাকাউন্ট নেই?{" "}
            <Link href="/register" className="font-semibold text-orange-text hover:underline">
              ফ্রি রেজিস্টার করো
            </Link>
          </p>
        </FieldGroup>
      </form>

      {siteConfig.features.useMock && (
        <section aria-labelledby="demo-title" className="rounded-card bg-al-0 p-5 shadow-[inset_0_0_0_1px_var(--color-al-2)]">
          <h2 id="demo-title" className="font-heading text-base font-bold">
            ডেমো হিসেবে দেখো
          </h2>
          <p className="mt-1 text-sm text-ink-2">মক মোড চালু আছে। পাসওয়ার্ড ছাড়াই যেকোনো রোলের ড্যাশবোর্ড দেখা যাবে।</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(["student", "teacher", "admin"] as const).map((r) => (
              <Button
                key={r}
                type="button"
                variant="outline"
                size="sm"
                disabled={demoBusy !== null}
                onClick={async () => {
                  setDemoBusy(r)
                  try {
                    await demoLogin(r)
                    go(r)
                  } catch {
                    toast.error("ডেমো লগইন হয়নি")
                    setDemoBusy(null)
                  }
                }}
              >
                {demoBusy === r ? "অপেক্ষা করো…" : roleLabel[r]}
              </Button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
