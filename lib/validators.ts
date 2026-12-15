import { z } from "zod"

/** Shared zod pieces with Bangla error messages. */

/** Bangladesh mobile: 01XXXXXXXXX (11 digits, operator digit 3–9). Accepts Bangla digits too. */
export const bdPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, "সঠিক মোবাইল নম্বর দাও (যেমন 01XXXXXXXXX)"))

export const email = z.string().trim().email("সঠিক ইমেইল দাও")

export const optionalEmail = z
  .string()
  .trim()
  .refine((v) => v === "" || z.email().safeParse(v).success, "সঠিক ইমেইল দাও")

export const password = z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে")

export const requiredText = (label: string) => z.string().trim().min(1, `${label} লিখতে হবে`)

/** Phone number or email, for the login form. */
export const phoneOrEmail = z
  .string()
  .trim()
  .min(1, "ফোন নম্বর বা ইমেইল লিখতে হবে")
  .refine(
    (v) => bdPhone.safeParse(v).success || z.email().safeParse(v).success,
    "সঠিক ফোন নম্বর (01XXXXXXXXX) বা ইমেইল দাও"
  )
