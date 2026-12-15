"use client"

import * as React from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ArrowRight, Check, ChevronDown, Info, Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { bdPhone, optionalEmail, password, requiredText } from "@/lib/validators"
import { toBnDigits } from "@/lib/bn"

export function ButtonDemo() {
  return (
    <div className="card-brand space-y-5 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="dark">শুরু করো</Button>
        <Button variant="orange">
          ফ্রি মডেল টেস্ট দাও <ArrowRight aria-hidden="true" />
        </Button>
        <Button variant="outline">বাতিল</Button>
        <Button variant="ghost">আরও দেখো</Button>
        <Button variant="secondary">সেকেন্ডারি</Button>
        <Button variant="destructive">মুছে ফেলো</Button>
        <Button variant="link">লিংক</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="lg">বড়</Button>
        <Button>ডিফল্ট</Button>
        <Button size="sm">ছোট</Button>
        <Button size="icon" variant="outline" aria-label="যোগ করো">
          <Plus aria-hidden="true" />
        </Button>
        <Button disabled>ডিজেবলড</Button>
        <Button variant="orange" disabled>
          ডিজেবলড
        </Button>
      </div>
      <p className="text-sm text-ink-2">
        অরেঞ্জ বাটনে সবসময় ১৮px / ৭০০ লেখা (কনট্রাস্টের নিয়ম)। ছোট কাজের জন্য ডার্ক বাটন। Tab চাপলে অরেঞ্জ ফোকাস রিং দেখা যাবে।
      </p>
    </div>
  )
}

const demoSchema = z
  .object({
    name: requiredText("নাম"),
    phone: bdPhone,
    email: optionalEmail,
    level: z.enum(["ssc", "hsc"], { error: "স্তর বেছে নাও" }),
    password,
    confirm: z.string(),
    terms: z.boolean().refine((v) => v, "শর্তাবলিতে সম্মতি দাও"),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "দুটি পাসওয়ার্ড মেলেনি", when: () => true })

type DemoInput = z.input<typeof demoSchema>

export function FormDemo() {
  const form = useForm<DemoInput>({
    resolver: zodResolver(demoSchema),
    defaultValues: { name: "", phone: "", email: "", password: "", confirm: "", level: undefined, terms: false },
    mode: "onTouched",
  })
  const { errors, isSubmitting } = form.formState

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(async () => {
        await new Promise((r) => setTimeout(r, 500))
        toast.success("ফর্ম ঠিক আছে (ডেমো, কিছু পাঠানো হয়নি)")
      })}
      className="card-brand max-w-xl p-6"
    >
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="sg-name">নাম</FieldLabel>
          <Input id="sg-name" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
          <FieldError errors={[errors.name]} />
        </Field>
        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="sg-phone">মোবাইল নম্বর</FieldLabel>
          <Input id="sg-phone" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" aria-invalid={!!errors.phone} {...form.register("phone")} />
          <FieldError errors={[errors.phone]} />
        </Field>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="sg-email">ইমেইল (ঐচ্ছিক)</FieldLabel>
          <Input id="sg-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
          <FieldError errors={[errors.email]} />
        </Field>
        <Field data-invalid={!!errors.level}>
          <FieldLabel htmlFor="sg-level">স্তর</FieldLabel>
          <Controller
            control={form.control}
            name="level"
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={field.onChange}>
                <SelectTrigger id="sg-level" className="w-full" aria-invalid={!!errors.level} onBlur={field.onBlur}>
                  <SelectValue placeholder="বেছে নাও" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ssc">SSC</SelectItem>
                  <SelectItem value="hsc">HSC</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.level]} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="sg-pass">পাসওয়ার্ড</FieldLabel>
            <Input id="sg-pass" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
            <FieldError errors={[errors.password]} />
          </Field>
          <Field data-invalid={!!errors.confirm}>
            <FieldLabel htmlFor="sg-confirm">আবার পাসওয়ার্ড</FieldLabel>
            <Input id="sg-confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
            <FieldError errors={[errors.confirm]} />
          </Field>
        </div>
        <Field orientation="horizontal" data-invalid={!!errors.terms}>
          <Controller
            control={form.control}
            name="terms"
            render={({ field }) => (
              <Checkbox id="sg-terms" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} aria-invalid={!!errors.terms} />
            )}
          />
          <FieldLabel htmlFor="sg-terms" className="font-normal">
            শর্তাবলি পড়েছি এবং রাজি আছি
          </FieldLabel>
        </Field>
        <FieldError errors={[errors.terms]} />
        <FieldDescription>খালি রেখে জমা দিলে বাংলায় ভুলের বার্তা দেখাবে।</FieldDescription>
        <Button type="submit" disabled={isSubmitting} className="w-fit">
          {isSubmitting ? "যাচাই হচ্ছে…" : "জমা দাও"}
        </Button>
      </FieldGroup>
    </form>
  )
}

export function ControlsDemo() {
  const [answer, setAnswer] = React.useState("b")
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="card-brand space-y-4 p-6">
        <p className="font-heading font-semibold">রেডিও (MCQ উত্তর)</p>
        <RadioGroup value={answer} onValueChange={setAnswer} aria-label="উত্তর বেছে নাও">
          {["ক", "খ", "গ", "ঘ"].map((l, i) => {
            const id = ["a", "b", "c", "d"][i]
            return (
              <div key={id} className="flex items-center gap-3">
                <RadioGroupItem value={id} id={`sg-opt-${id}`} />
                <Label htmlFor={`sg-opt-${id}`}>
                  ({l}) উত্তর {l}
                </Label>
              </div>
            )
          })}
        </RadioGroup>
      </div>
      <div className="card-brand space-y-5 p-6">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="sg-switch">লিডারবোর্ডে আমার নাম দেখাও</Label>
          <Switch id="sg-switch" defaultChecked />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sg-textarea">সন্দেহ লেখো</Label>
          <Textarea id="sg-textarea" placeholder="প্রশ্নের কোন অংশ বুঝতে পারোনি?" />
        </div>
        <div className="space-y-2">
          <p className="text-sm text-ink-2">Progress (shadcn)</p>
          <Progress value={62} aria-label="অগ্রগতি" />
        </div>
      </div>
    </div>
  )
}

export function OverlayDemo() {
  return (
    <div className="card-brand flex flex-wrap items-center gap-3 p-6">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">ডায়ালগ</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>পরীক্ষা জমা দেবে?</DialogTitle>
            <DialogDescription>
              এখনো <span className="num">{toBnDigits(3)}</span>টি প্রশ্নের উত্তর দাওনি। জমা দিলে আর পরিবর্তন করা যাবে না।
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">ফিরে যাও</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button onClick={() => toast("জমা হয়েছে (ডেমো)")}>জমা দাও</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">শিট</Button>
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>প্রশ্নের প্রিভিউ</SheetTitle>
            <SheetDescription>প্রশ্নব্যাংকের প্রিভিউ ড্রয়ার এভাবে খুলবে।</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            ড্রপডাউন <ChevronDown aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>কাজ</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>এডিট</DropdownMenuItem>
          <DropdownMenuItem>কপি করো</DropdownMenuItem>
          <DropdownMenuItem variant="destructive">মুছে ফেলো</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="তথ্য">
            <Info aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>নির্ভুলতা = সঠিক ÷ উত্তর দেওয়া প্রশ্ন</TooltipContent>
      </Tooltip>

      <Button variant="dark" onClick={() => toast.success("সেভ হয়েছে")}>
        টোস্ট
      </Button>
      <Button variant="outline" onClick={() => toast.error("কিছু একটা সমস্যা হয়েছে")}>
        এরর টোস্ট
      </Button>
    </div>
  )
}

export function DataDisplayDemo() {
  const rows = [
    { rank: 1, name: "শিক্ষার্থী ০১", score: 96, ok: true },
    { rank: 2, name: "শিক্ষার্থী ০২", score: 91, ok: true },
    { rank: 3, name: "শিক্ষার্থী ০৩", score: 47, ok: false },
  ]
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="card-brand overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>র‍্যাংক</TableHead>
              <TableHead>নাম</TableHead>
              <TableHead className="text-right">স্কোর</TableHead>
              <TableHead>অবস্থা</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.rank} data-state={r.rank === 2 ? "selected" : undefined}>
                <TableCell className="num font-semibold">{toBnDigits(r.rank)}</TableCell>
                <TableCell>{r.name}</TableCell>
                <TableCell className="num text-right">{toBnDigits(r.score)}</TableCell>
                <TableCell>
                  {r.ok ? (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-success">
                      <Check aria-hidden="true" className="size-4" /> সঠিক
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-danger">
                      <X aria-hidden="true" className="size-4" /> ভুল
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-6">
        <div className="card-brand flex flex-wrap items-center gap-3 p-5">
          <Badge>ডিফল্ট</Badge>
          <Badge variant="secondary">সেকেন্ডারি</Badge>
          <Badge variant="outline">আউটলাইন</Badge>
          <Badge variant="destructive">ডেস্ট্রাকটিভ</Badge>
          <Avatar>
            <AvatarFallback className="bg-ink text-xs font-bold text-white">শন</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback className="bg-orange-tint text-xs font-bold text-orange-text">শক</AvatarFallback>
          </Avatar>
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="card-brand p-5">
          <Tabs defaultValue="correct">
            <TabsList>
              <TabsTrigger value="correct">সঠিক</TabsTrigger>
              <TabsTrigger value="wrong">ভুল</TabsTrigger>
              <TabsTrigger value="skipped">বাদ</TabsTrigger>
            </TabsList>
            <TabsContent value="correct" className="pt-3 text-[15px] text-ink-2">
              shadcn Tabs-ও SegTabs-এর মতো দেখায়।
            </TabsContent>
            <TabsContent value="wrong" className="pt-3 text-[15px] text-ink-2">
              ভুল উত্তরের তালিকা।
            </TabsContent>
            <TabsContent value="skipped" className="pt-3 text-[15px] text-ink-2">
              বাদ দেওয়া প্রশ্ন।
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <div className="card-brand px-6 py-2 lg:col-span-2">
        <Accordion type="single" collapsible>
          <AccordionItem value="a">
            <AccordionTrigger>নির্ভুলতা কীভাবে হিসাব হয়?</AccordionTrigger>
            <AccordionContent>নমুনা উত্তর: সঠিক উত্তরের সংখ্যাকে মোট উত্তর দেওয়া প্রশ্ন দিয়ে ভাগ করে।</AccordionContent>
          </AccordionItem>
          <AccordionItem value="b">
            <AccordionTrigger>লাইভ পরীক্ষা কখন হয়?</AccordionTrigger>
            <AccordionContent>নমুনা উত্তর: সময়সূচি লাইভ পরীক্ষার পেজে থাকবে।</AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  )
}
