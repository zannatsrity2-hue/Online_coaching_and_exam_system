"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { MessageCircleQuestion } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { MathText } from "./math-text"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"

const schema = z.object({
  text: z.string().trim().min(10, "কোন অংশটা বুঝোনি, অন্তত ১০ অক্ষরে লেখো").max(1000, "১০০০ অক্ষরের মধ্যে লেখো"),
})

/** "সন্দেহ জিজ্ঞেস করো": sends a doubt about one question to the teachers. */
export function DoubtDialog({
  questionId,
  attemptId,
  questionText,
  questionLabel,
}: {
  questionId: string
  attemptId: string
  questionText: string
  /** e.g. "প্রশ্ন ৩", so each trigger button has a distinct name. */
  questionLabel: string
}) {
  const [open, setOpen] = React.useState(false)
  const qc = useQueryClient()
  const router = useRouter()
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { text: "" } })
  const { errors, isSubmitting } = form.formState
  const fieldId = `doubt-${questionId}`

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (!v) form.reset()
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" aria-label={`${questionLabel} নিয়ে সন্দেহ জিজ্ঞেস করো`}>
          <MessageCircleQuestion aria-hidden="true" />
          সন্দেহ জিজ্ঞেস করো
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>সন্দেহ জিজ্ঞেস করো</DialogTitle>
          <DialogDescription>শিক্ষক উত্তর দিলে নোটিফিকেশন পাবে।</DialogDescription>
        </DialogHeader>
        <div className="max-h-32 overflow-y-auto rounded-btn bg-al-0 p-3 text-sm">
          <MathText text={questionText} />
        </div>
        <form
          noValidate
          id={`${fieldId}-form`}
          onSubmit={form.handleSubmit(async ({ text }) => {
            try {
              await api.doubts.create({ questionId, attemptId, text })
              void qc.invalidateQueries({ queryKey: qk.doubts.all })
              toast.success("সন্দেহ পাঠানো হয়েছে", {
                description: "আমার সন্দেহ পেজে উত্তর দেখতে পাবে।",
                action: { label: "দেখো", onClick: () => router.push("/doubts") },
              })
              setOpen(false)
              form.reset()
            } catch (err) {
              form.setError("text", { message: err instanceof ApiError ? err.message : "পাঠানো যায়নি। আবার চেষ্টা করো।" })
            }
          })}
        >
          <Field data-invalid={!!errors.text}>
            <FieldLabel htmlFor={fieldId}>তোমার প্রশ্ন</FieldLabel>
            <Textarea id={fieldId} rows={4} aria-invalid={!!errors.text} {...form.register("text")} />
            <FieldDescription>
              আগের সন্দেহগুলো <Link href="/doubts" className="font-semibold text-orange-text underline underline-offset-4">আমার সন্দেহ</Link> পেজে।
            </FieldDescription>
            <FieldError errors={[errors.text]} />
          </Field>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">বাতিল</Button>
          </DialogClose>
          <Button type="submit" form={`${fieldId}-form`} variant="dark" disabled={isSubmitting}>
            {isSubmitting ? "পাঠানো হচ্ছে…" : "পাঠাও"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
