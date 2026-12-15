"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { api, ApiError } from "@/lib/api"
import { bdPhone, requiredText } from "@/lib/validators"

const schema = z.object({
  name: requiredText("নাম"),
  phone: bdPhone,
  message: z.string().trim().min(10, "বার্তাটা অন্তত ১০ অক্ষরের লেখো").max(1000, "বার্তা ১০০০ অক্ষরের মধ্যে রাখো"),
})
type ContactValues = z.input<typeof schema>

export function ContactForm() {
  const form = useForm<ContactValues, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", phone: "", message: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })
  const { errors, isSubmitting } = form.formState

  return (
    <form
      noValidate
      aria-labelledby="contact-form-title"
      className="card-brand p-6"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await api.site.contact(values)
          toast.success("তোমার বার্তা পৌঁছেছে। শীঘ্রই যোগাযোগ করা হবে।")
          form.reset()
        } catch (err) {
          toast.error(err instanceof ApiError ? err.message : "বার্তা পাঠানো যায়নি। আবার চেষ্টা করো।")
        }
      })}
    >
      <h3 id="contact-form-title" className="text-h3 mb-5">
        বার্তা পাঠাও
      </h3>
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="c-name">নাম</FieldLabel>
          <Input id="c-name" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
          <FieldError errors={[errors.name]} />
        </Field>
        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="c-phone">মোবাইল নম্বর</FieldLabel>
          <Input id="c-phone" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" aria-invalid={!!errors.phone} {...form.register("phone")} />
          <FieldError errors={[errors.phone]} />
        </Field>
        <Field data-invalid={!!errors.message}>
          <FieldLabel htmlFor="c-message">বার্তা</FieldLabel>
          <Textarea id="c-message" rows={5} aria-invalid={!!errors.message} {...form.register("message")} />
          <FieldError errors={[errors.message]} />
        </Field>
        <Button type="submit" variant="dark" disabled={isSubmitting} className="w-fit">
          <Send aria-hidden="true" />
          {isSubmitting ? "পাঠানো হচ্ছে…" : "পাঠাও"}
        </Button>
      </FieldGroup>
    </form>
  )
}
