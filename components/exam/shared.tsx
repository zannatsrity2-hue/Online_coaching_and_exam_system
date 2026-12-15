"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { ChevronRight, Radio, BookOpenCheck } from "lucide-react"
import { api, ApiError } from "@/lib/api"
import { bnPercent, formatBnDate, formatBnDuration, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { AttemptSummary, ChapterTestKind } from "@/types/exam"

/** The three chapter test types (CLAUDE.md page 10). Counts are the targets; the exam shows the real number. */
export const TEST_KINDS: { kind: ChapterTestKind; title: string; meta: string; text: string }[] = [
  { kind: "quick", title: "কুইক টেস্ট", meta: "১০ MCQ · ১০ মিনিট", text: "অধ্যায় পড়া শেষে দ্রুত যাচাই।" },
  { kind: "full", title: "পূর্ণ অধ্যায়", meta: "২৫ MCQ · ৩০ মিনিট", text: "পুরো অধ্যায়ের সব টপিক থেকে।" },
  { kind: "board", title: "বোর্ড প্রশ্ন", meta: "আগের বোর্ড পরীক্ষার প্রশ্ন", text: "বোর্ডে যেভাবে এসেছে, সেভাবে।" },
]

/** Accuracy of an attempt: correct ÷ answered (skipped questions don't count). */
export const attemptAccuracy = (a: { correct: number; wrong: number }) =>
  a.correct + a.wrong === 0 ? 0 : a.correct / (a.correct + a.wrong)

/** Create the chapter test on the server, then open its instructions page. */
export function useStartChapterTest() {
  const router = useRouter()
  return useMutation({
    mutationFn: ({ chapterId, kind }: { chapterId: string; kind: ChapterTestKind }) => api.exams.chapterTest(chapterId, kind),
    onSuccess: (exam) => router.push(`/exams/${exam.id}/instructions`),
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "টেস্ট শুরু করা যায়নি"),
  })
}

/** Compact list of attempts linking to their results. */
export function AttemptRows({ attempts, className }: { attempts: AttemptSummary[]; className?: string }) {
  return (
    <ul className={cn("card-brand divide-y divide-al-2", className)}>
      {attempts.map((a) => {
        const acc = attemptAccuracy(a)
        return (
          <li key={a.id}>
            <Link href={`/results/${a.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-al-0 sm:px-5">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full",
                  a.exam.type === "live" ? "bg-orange-tint text-orange-text" : "bg-al-0 text-ink"
                )}
              >
                {a.exam.type === "live" ? <Radio className="size-4" /> : <BookOpenCheck className="size-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-heading font-semibold">{a.exam.title}</span>
                <span className="block text-xs text-ink-2">
                  {formatBnDate(a.submittedAt, { year: false })} · {formatBnDuration(a.timeTakenSec)}
                  {a.rank ? ` · র‍্যাংক ${toBnDigits(a.rank)}` : ""}
                </span>
              </span>
              <span className="text-right">
                <span className="num block font-bold">
                  {toBnDigits(a.score)}/{toBnDigits(a.totalMarks)}
                </span>
                <span className="text-xs text-ink-2">{bnPercent(acc)}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink-2" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
