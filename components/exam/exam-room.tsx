"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { AlertTriangle, ChevronLeft, ChevronRight, Eraser, Flag, LayoutGrid, Rows3, Send } from "lucide-react"
import { Countdown, ErrorState, PageSkeleton, Ruler, SegTabs, useNow } from "@/components/brand"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { MathText } from "./math-text"
import { useAuth } from "@/components/providers"
import { api, ApiError, type ExamWithStatus } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { ExamQuestion, OptionId } from "@/types/question"

const LABELS = ["ক", "খ", "গ", "ঘ"]

/* ------------------------------------------------------------------ */
/* Session: everything needed to survive a refresh, kept in localStorage */
/* ------------------------------------------------------------------ */
type Session = {
  v: 1
  examId: string
  startedAt: number
  /** Question ids in display order (shuffled once). */
  order: string[]
  /** Option ids in display order per question. */
  optionOrder: Record<string, OptionId[]>
  answers: Record<string, OptionId>
  marked: string[]
  visited: string[]
  timeSpent: Record<string, number>
  current: number
  /** When the current question was opened (ms), for time-per-question. */
  enteredAt: number
  tabSwitches: number
}

const storageKey = (userId: string, examId: string) => `countdown.exam.${userId}.${examId}`

function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function loadOrCreate(userId: string, exam: ExamWithStatus, questions: ExamQuestion[]): Session {
  const ids = questions.map((q) => q.id)
  try {
    const raw = localStorage.getItem(storageKey(userId, exam.id))
    if (raw) {
      const s = JSON.parse(raw) as Session
      const sameSet = s.v === 1 && s.order.length === ids.length && s.order.every((id) => ids.includes(id))
      if (sameSet) return s
    }
  } catch {
    /* unreadable storage: start fresh */
  }
  const now = Date.now()
  const order = exam.settings.shuffleQuestions ? shuffle(ids) : ids
  const optionOrder = Object.fromEntries(
    questions.map((q) => {
      const o = q.options.map((x) => x.id)
      return [q.id, exam.settings.shuffleOptions ? shuffle(o) : o]
    })
  )
  return {
    v: 1, examId: exam.id, startedAt: now, order, optionOrder, answers: {}, marked: [],
    visited: order.slice(0, 1), timeSpent: {}, current: 0, enteredAt: now, tabSwitches: 0,
  }
}

function save(userId: string, s: Session) {
  try {
    localStorage.setItem(storageKey(userId, s.examId), JSON.stringify(s))
  } catch {
    /* storage full or blocked: the exam keeps working, only refresh-safety is lost */
  }
}

/** Close the timer on the current question and return the updated time map. */
function closeTimer(s: Session, at: number): Record<string, number> {
  const id = s.order[s.current]
  const add = Math.max(0, Math.round((at - s.enteredAt) / 1000))
  return { ...s.timeSpent, [id]: (s.timeSpent[id] ?? 0) + add }
}

/* ------------------------------------------------------------------ */
/* Page 12 entry: load exam + questions, guard, then mount the session  */
/* ------------------------------------------------------------------ */
export function ExamRoom() {
  const { examId } = useParams<{ examId: string }>()
  const { user } = useAuth()
  const exam = useQuery({ queryKey: qk.exams.detail(examId), queryFn: () => api.exams.get(examId) })
  const questions = useQuery({ queryKey: qk.exams.questions(examId), queryFn: () => api.exams.questions(examId), staleTime: Infinity })

  if (exam.isPending || questions.isPending || !user) {
    return (
      <div className="container-site py-10">
        <PageSkeleton />
      </div>
    )
  }
  if (exam.isError || questions.isError) {
    return (
      <div className="container-site py-10">
        <div className="card-brand">
          <ErrorState
            title={(exam.error ?? questions.error)?.message}
            onRetry={() => {
              void exam.refetch()
              void questions.refetch()
            }}
          />
        </div>
      </div>
    )
  }

  const e = exam.data
  const blocked =
    (e.settings.oneAttempt && e.myAttemptId && "তুমি এই পরীক্ষা আগেই দিয়েছো।") ||
    (e.type === "live" && e.status !== "live" && (e.status === "ended" ? "এই লাইভ পরীক্ষার সময় শেষ।" : "পরীক্ষা এখনো শুরু হয়নি।")) ||
    (questions.data.length === 0 && "এই পরীক্ষায় কোনো প্রশ্ন নেই।")
  if (blocked) {
    return (
      <div className="container-site py-16">
        <div className="card-brand mx-auto max-w-lg space-y-4 p-8 text-center">
          <p className="font-heading text-xl font-bold">{blocked}</p>
          <Button asChild variant="dark">
            <Link href={e.myAttemptId ? `/results/${e.myAttemptId}` : `/exams/${e.id}/instructions`}>
              {e.myAttemptId ? "ফলাফল দেখো" : "ফিরে যাও"}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return <ExamSession userId={user.id} exam={e} questions={questions.data} />
}

/* ------------------------------------------------------------------ */
/* The running exam                                                     */
/* ------------------------------------------------------------------ */
function ExamSession({ userId, exam, questions }: { userId: string; exam: ExamWithStatus; questions: ExamQuestion[] }) {
  const router = useRouter()
  const qc = useQueryClient()
  const [s, setS] = React.useState<Session>(() => loadOrCreate(userId, exam, questions))
  const [view, setView] = React.useState<"single" | "list">("single")
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [paletteOpen, setPaletteOpen] = React.useState(false)
  const [status, setStatus] = React.useState<"running" | "submitting" | "done">("running")
  const [autoSubmitted, setAutoSubmitted] = React.useState(false)
  const now = useNow()

  const byId = React.useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions])
  const total = s.order.length
  const answered = Object.keys(s.answers).length
  const unanswered = total - answered

  const deadline = Math.min(
    s.startedAt + exam.durationSec * 1000,
    exam.type === "live" && exam.end ? new Date(exam.end).getTime() : Infinity
  )
  const timeUp = now !== null && now >= deadline

  // Save on every change so a refresh never loses answers.
  React.useEffect(() => {
    if (status !== "done") save(userId, s)
  }, [s, status, userId])

  /* ---- actions ---- */
  const goTo = React.useCallback((i: number) => {
    setS((p) => {
      if (i < 0 || i >= p.order.length || i === p.current) return p
      const at = Date.now()
      return {
        ...p,
        timeSpent: closeTimer(p, at),
        current: i,
        enteredAt: at,
        visited: p.visited.includes(p.order[i]) ? p.visited : [...p.visited, p.order[i]],
      }
    })
  }, [])

  const choose = React.useCallback((qid: string, opt: OptionId | null) => {
    setS((p) => {
      const index = p.order.indexOf(qid)
      const at = Date.now()
      // Answering in list view moves "current" there, so time is counted on the right question.
      const moved =
        index !== p.current
          ? { timeSpent: closeTimer(p, at), current: index, enteredAt: at, visited: p.visited.includes(qid) ? p.visited : [...p.visited, qid] }
          : {}
      const answers = { ...p.answers }
      if (opt === null) delete answers[qid]
      else answers[qid] = opt
      return { ...p, ...moved, answers }
    })
  }, [])

  const toggleMark = React.useCallback((qid: string) => {
    setS((p) => ({ ...p, marked: p.marked.includes(qid) ? p.marked.filter((x) => x !== qid) : [...p.marked, qid] }))
  }, [])

  const submit = React.useCallback(
    async (auto: boolean) => {
      if (status !== "running") return
      setStatus("submitting")
      setConfirmOpen(false)
      if (auto) setAutoSubmitted(true)
      const at = Date.now()
      const timeSpent = closeTimer(s, at)
      try {
        const attempt = await api.exams.submit(exam.id, {
          answers: s.order.map((qid) => ({
            questionId: qid,
            choice: s.answers[qid] ?? null,
            timeSpentSec: timeSpent[qid] ?? 0,
            markedForReview: s.marked.includes(qid),
          })),
          tabSwitches: s.tabSwitches,
        })
        setStatus("done")
        try {
          localStorage.removeItem(storageKey(userId, exam.id))
        } catch {
          /* ignore */
        }
        void qc.invalidateQueries({ queryKey: qk.attempts.all })
        void qc.invalidateQueries({ queryKey: qk.exams.all })
        void qc.invalidateQueries({ queryKey: qk.progress.all })
        void qc.invalidateQueries({ queryKey: qk.mistakes })
        toast.success(auto ? "সময় শেষ, উত্তর জমা হয়েছে" : "উত্তর জমা হয়েছে")
        router.replace(`/results/${attempt.id}`)
      } catch (err) {
        setStatus("running")
        toast.error(err instanceof ApiError ? err.message : "জমা দেওয়া যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করো।")
      }
    },
    [exam.id, qc, router, s, status, userId]
  )

  // Auto-submit at zero (scheduled, so state changes happen outside the effect body).
  React.useEffect(() => {
    if (!timeUp || status !== "running") return
    const id = setTimeout(() => void submit(true), 0)
    return () => clearTimeout(id)
  }, [timeUp, status, submit])

  // Warn before leaving mid-exam.
  React.useEffect(() => {
    if (status === "done") return
    const onBeforeUnload = (ev: BeforeUnloadEvent) => {
      ev.preventDefault()
      ev.returnValue = ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [status])

  // Count tab / app switches.
  React.useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden" && status === "running") {
        setS((p) => ({ ...p, tabSwitches: p.tabSwitches + 1 }))
        toast.warning("পরীক্ষার সময় অন্য ট্যাবে যাওয়া গোনা হচ্ছে")
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [status])

  // Keyboard: 1–4 / A–D choose, ← → move, M marks.
  React.useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || confirmOpen || paletteOpen || status !== "running") return
      const t = ev.target as HTMLElement | null
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return
      const qid = s.order[s.current]
      const opts = s.optionOrder[qid] ?? []
      const k = ev.key.toLowerCase()
      const idx = ["1", "2", "3", "4"].indexOf(k) >= 0 ? Number(k) - 1 : ["a", "b", "c", "d"].indexOf(k)
      if (idx >= 0 && opts[idx]) {
        ev.preventDefault()
        choose(qid, opts[idx])
      } else if (ev.key === "ArrowRight") {
        ev.preventDefault()
        goTo(s.current + 1)
      } else if (ev.key === "ArrowLeft") {
        ev.preventDefault()
        goTo(s.current - 1)
      } else if (k === "m") {
        toggleMark(qid)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [choose, confirmOpen, goTo, paletteOpen, s, status, toggleMark])

  const currentId = s.order[s.current]
  const palette = (
    <Palette s={s} onPick={(i) => { goTo(i); setPaletteOpen(false); if (view === "list") document.getElementById(`q-${s.order[i]}`)?.scrollIntoView({ block: "start" }) }} />
  )

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Sticky header: title, timer, submit, progress */}
      <header className="sticky top-0 z-30 border-b border-al-2 bg-surface/95 backdrop-blur">
        <div className="container-site flex items-center gap-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-[15px] font-bold">{exam.title}</p>
            <p className="text-xs text-ink-2">
              প্রশ্ন <span className="num">{toBnDigits(s.current + 1)}/{toBnDigits(total)}</span>
            </p>
          </div>
          <Countdown
            target={new Date(deadline).toISOString()}
            units={exam.durationSec >= 3600 ? "hms" : "ms"}
            size="sm"
            tone="auto"
            srPrefix="পরীক্ষার বাকি সময়"
          />
          <Button variant="dark" size="sm" className="max-sm:px-3" onClick={() => setConfirmOpen(true)} disabled={status !== "running"}>
            <Send aria-hidden="true" />
            <span className="max-sm:sr-only">জমা দাও</span>
          </Button>
        </div>
        <div className="container-site pb-1">
          <Ruler
            size="sm"
            value={total ? answered / total : 0}
            majors={5}
            minorPerGap={3}
            aria-label="উত্তর দেওয়ার অগ্রগতি"
            valueText={`${toBnDigits(answered)}টি উত্তর দিয়েছো, মোট ${toBnDigits(total)}টি`}
          />
        </div>
      </header>

      {s.tabSwitches > 0 && (
        <div role="status" className="bg-danger-tint text-danger">
          <p className="container-site flex items-center gap-2 py-2 text-sm font-semibold">
            <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
            পরীক্ষার মধ্যে অন্য ট্যাব/অ্যাপে গেছো <span className="num">{toBnDigits(s.tabSwitches)}</span> বার। এটা শিক্ষকের কাছে রিপোর্ট হবে।
          </p>
        </div>
      )}

      <div className="container-site grid flex-1 grid-cols-1 gap-6 py-6 pb-28 lg:grid-cols-[1fr_300px] lg:pb-8">
        <main id="exam-main" className="min-w-0 space-y-4">
          <div className="hidden items-center justify-between gap-3 md:flex">
            <SegTabs
              aria-label="প্রশ্ন দেখার ধরন"
              size="sm"
              items={[
                { value: "single", label: <span className="inline-flex items-center gap-1.5"><LayoutGrid aria-hidden="true" className="size-4" />একটি করে</span> },
                { value: "list", label: <span className="inline-flex items-center gap-1.5"><Rows3 aria-hidden="true" className="size-4" />সব প্রশ্ন</span> },
              ]}
              value={view}
              onValueChange={setView}
            />
            <p className="text-xs text-ink-2">কিবোর্ড: ১–৪ / A–D উত্তর · ← → প্রশ্ন বদলাও · M চিহ্নিত</p>
          </div>

          {view === "single" ? (
            <QuestionCard
              q={byId.get(currentId) as ExamQuestion}
              index={s.current}
              order={s.optionOrder[currentId] ?? []}
              choice={s.answers[currentId]}
              marked={s.marked.includes(currentId)}
              onChoose={choose}
              onMark={toggleMark}
            />
          ) : (
            s.order.map((qid, i) => (
              <QuestionCard
                key={qid}
                q={byId.get(qid) as ExamQuestion}
                index={i}
                order={s.optionOrder[qid] ?? []}
                choice={s.answers[qid]}
                marked={s.marked.includes(qid)}
                onChoose={choose}
                onMark={toggleMark}
                active={i === s.current}
              />
            ))
          )}

          {view === "single" && (
            <div className="hidden items-center justify-between gap-3 md:flex">
              <Button variant="outline" onClick={() => goTo(s.current - 1)} disabled={s.current === 0}>
                <ChevronLeft aria-hidden="true" /> আগের প্রশ্ন
              </Button>
              {s.current < total - 1 ? (
                <Button variant="dark" onClick={() => goTo(s.current + 1)}>
                  পরের প্রশ্ন <ChevronRight aria-hidden="true" />
                </Button>
              ) : (
                <Button variant="dark" onClick={() => setConfirmOpen(true)}>
                  <Send aria-hidden="true" /> জমা দাও
                </Button>
              )}
            </div>
          )}
        </main>

        <aside aria-label="প্রশ্নের তালিকা" className="hidden lg:block">
          <div className="card-brand sticky top-28 space-y-4 p-5">{palette}</div>
        </aside>
      </div>

      {/* Mobile / tablet bottom bar */}
      <nav aria-label="প্রশ্ন বদলাও" className="fixed inset-x-0 bottom-0 z-30 border-t border-al-2 bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="container-site flex items-center gap-2 py-2.5">
          <Button variant="outline" size="icon" aria-label="আগের প্রশ্ন" onClick={() => goTo(s.current - 1)} disabled={s.current === 0}>
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="flex-1">
                <LayoutGrid aria-hidden="true" />
                প্রশ্ন তালিকা · <span className="num">{toBnDigits(answered)}/{toBnDigits(total)}</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto rounded-t-card">
              <SheetHeader>
                <SheetTitle>প্রশ্নের তালিকা</SheetTitle>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6">{palette}</div>
            </SheetContent>
          </Sheet>
          {s.current < total - 1 ? (
            <Button variant="dark" size="icon" aria-label="পরের প্রশ্ন" onClick={() => goTo(s.current + 1)}>
              <ChevronRight aria-hidden="true" />
            </Button>
          ) : (
            <Button variant="dark" onClick={() => setConfirmOpen(true)}>
              জমা দাও
            </Button>
          )}
        </div>
      </nav>

      {/* Submit confirmation */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>পরীক্ষা জমা দেবে?</DialogTitle>
            <DialogDescription>জমা দিলে আর উত্তর বদলানো যাবে না।</DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-btn bg-al-0 p-3">
              <dt className="text-xs text-ink-2">উত্তর দিয়েছো</dt>
              <dd className="num text-2xl font-bold">{toBnDigits(answered)}</dd>
            </div>
            <div className={cn("rounded-btn p-3", unanswered ? "bg-danger-tint text-danger" : "bg-al-0")}>
              <dt className="text-xs">বাকি</dt>
              <dd className="num text-2xl font-bold">{toBnDigits(unanswered)}</dd>
            </div>
            <div className="rounded-btn bg-orange-tint p-3 text-orange-text">
              <dt className="text-xs">চিহ্নিত</dt>
              <dd className="num text-2xl font-bold">{toBnDigits(s.marked.length)}</dd>
            </div>
          </dl>
          {unanswered > 0 && <p className="text-sm text-danger">এখনো {toBnDigits(unanswered)}টি প্রশ্নের উত্তর দাওনি।</p>}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">ফিরে যাও</Button>
            </DialogClose>
            <Button variant="dark" onClick={() => void submit(false)} disabled={status !== "running"}>
              {status === "submitting" ? "জমা হচ্ছে…" : "জমা দাও"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Time-up overlay */}
      {(autoSubmitted || (timeUp && status !== "done")) && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="timeup-title" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
          <div className="card-brand max-w-sm space-y-3 p-6 text-center">
            <p id="timeup-title" className="font-heading text-xl font-bold">
              সময় শেষ!
            </p>
            <p className="text-ink-2">{status === "running" ? "জমা দেওয়া যায়নি। আবার চেষ্টা করো।" : "তোমার উত্তর জমা হচ্ছে…"}</p>
            {status === "running" && (
              <Button variant="dark" onClick={() => void submit(true)}>
                আবার চেষ্টা করো
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* One question with its options                                        */
/* ------------------------------------------------------------------ */
type QuestionCardProps = {
  q: ExamQuestion
  index: number
  order: OptionId[]
  choice?: OptionId
  marked: boolean
  active?: boolean
  onChoose: (qid: string, opt: OptionId | null) => void
  onMark: (qid: string) => void
}

function QuestionCard({ q, index, order, choice, marked, active, onChoose, onMark }: QuestionCardProps) {
  const groupId = `q-${q.id}`
  return (
    <section id={groupId} aria-labelledby={`${groupId}-title`} className={cn("card-brand scroll-mt-32 space-y-5 p-5 sm:p-6", active && "shadow-[0_1px_0_rgb(0_0_0/0.06),inset_0_0_0_2px_var(--color-peach)]")}>
      <div className="flex items-start justify-between gap-3">
        <h2 id={`${groupId}-title`} className="font-heading text-sm font-semibold text-ink-2">
          প্রশ্ন <span className="num">{toBnDigits(index + 1)}</span>
        </h2>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={marked}
          onClick={() => onMark(q.id)}
          className={cn(marked && "bg-orange-tint text-orange-text hover:bg-orange-tint")}
        >
          <Flag aria-hidden="true" className={cn(marked && "fill-current")} />
          {marked ? "চিহ্নিত" : "রিভিউর জন্য চিহ্নিত করো"}
        </Button>
      </div>

      <MathText as="div" text={q.text} className="text-[17px] leading-relaxed font-medium" />
      {q.imageUrl && (
        // Question images come from the API's storage, sizes unknown: plain img on purpose.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={q.imageUrl} alt="প্রশ্নের ছবি" loading="lazy" className="max-h-72 rounded-btn object-contain" />
      )}

      <div role="radiogroup" aria-labelledby={`${groupId}-title`} className="grid gap-2.5">
        {order.map((optId, i) => {
          const opt = q.options.find((o) => o.id === optId)
          if (!opt) return null
          const selected = choice === optId
          return (
            <button
              key={optId}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChoose(q.id, optId)}
              className={cn(
                "flex min-h-14 w-full items-center gap-3 rounded-[10px] px-3.5 py-3 text-left transition-colors",
                selected
                  ? "bg-orange-tint shadow-[inset_0_0_0_2px_var(--color-ink)]"
                  : "bg-surface shadow-[inset_0_0_0_1px_var(--color-steel)] hover:bg-al-0"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold",
                  selected ? "bg-ink text-white" : "bg-al-0 text-ink-2 shadow-[inset_0_0_0_1px_var(--color-al-2)]"
                )}
              >
                {LABELS[i]}
              </span>
              <span className="min-w-0 flex-1 space-y-2">
                <MathText text={opt.text} className="text-[16px]" />
                {opt.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={opt.imageUrl} alt={`বিকল্প ${LABELS[i]}-এর ছবি`} loading="lazy" className="block max-h-40 rounded-btn object-contain" />
                )}
              </span>
            </button>
          )
        })}
      </div>

      {choice && (
        <button
          type="button"
          onClick={() => onChoose(q.id, null)}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-ink-2 hover:text-ink"
        >
          <Eraser aria-hidden="true" className="size-4" />
          উত্তর মুছে ফেলো
        </button>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Question palette: answered, skipped, marked, current                 */
/* ------------------------------------------------------------------ */
function Palette({ s, onPick }: { s: Session; onPick: (i: number) => void }) {
  return (
    <>
      <ol className="grid grid-cols-5 gap-2">
        {s.order.map((qid, i) => {
          const isAnswered = !!s.answers[qid]
          const isMarked = s.marked.includes(qid)
          const isSkipped = !isAnswered && s.visited.includes(qid) && i !== s.current
          const isCurrent = i === s.current
          const state = [
            isAnswered ? "উত্তর দেওয়া" : isSkipped ? "বাদ গেছে" : "দেখা হয়নি",
            isMarked ? "চিহ্নিত" : "",
            isCurrent ? "এখন এখানে" : "",
          ]
            .filter(Boolean)
            .join(", ")
          return (
            <li key={qid}>
              <button
                type="button"
                onClick={() => onPick(i)}
                aria-label={`প্রশ্ন ${toBnDigits(i + 1)}: ${state}`}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "num relative flex aspect-square w-full items-center justify-center rounded-btn text-sm font-bold transition-colors",
                  isAnswered
                    ? "bg-ink text-white"
                    : isSkipped
                      ? "bg-danger-tint text-danger shadow-[inset_0_0_0_1px_var(--color-danger)]"
                      : "bg-surface text-ink-2 shadow-[inset_0_0_0_1px_var(--color-steel)]",
                  isCurrent && "ring-2 ring-orange ring-offset-2 ring-offset-surface"
                )}
              >
                {toBnDigits(i + 1)}
                {isMarked && <Flag aria-hidden="true" className="absolute -top-1 -right-1 size-3.5 fill-orange text-orange" />}
              </button>
            </li>
          )
        })}
      </ol>
      <ul className="grid grid-cols-2 gap-2 text-xs text-ink-2">
        <li className="flex items-center gap-2"><span className="size-3.5 rounded-sm bg-ink" />উত্তর দেওয়া</li>
        <li className="flex items-center gap-2"><span className="size-3.5 rounded-sm bg-danger-tint shadow-[inset_0_0_0_1px_var(--color-danger)]" />বাদ গেছে</li>
        <li className="flex items-center gap-2"><Flag aria-hidden="true" className="size-3.5 fill-orange text-orange" />চিহ্নিত</li>
        <li className="flex items-center gap-2"><span className="size-3.5 rounded-sm ring-2 ring-orange" />এখন এখানে</li>
      </ul>
    </>
  )
}
