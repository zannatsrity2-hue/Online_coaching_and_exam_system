import type { Attempt } from "@/types/exam"
import type { Question } from "@/types/question"
import type { Chapter, ChapterProgress, Subject, SubjectProgress, Topic, TopicProgress } from "@/types/syllabus"
import type { Mistake, ProgressReport, ProgressStat, TimelinePoint } from "@/types/progress"
import { masteryFromAccuracy } from "@/lib/mastery"

type Db = { attempts: Attempt[]; questions: Question[]; subjects: Subject[]; chapters: Chapter[]; topics: Topic[] }

type Acc = { answered: number; correct: number; seen: number; time: number; tests: Set<string> }
const blank = (): Acc => ({ answered: 0, correct: 0, seen: 0, time: 0, tests: new Set() })

function stat(id: string, name: string, a: Acc | undefined, parentId?: string): ProgressStat {
  const x = a ?? blank()
  return {
    id,
    name,
    parentId,
    accuracy: x.answered ? x.correct / x.answered : null,
    answered: x.answered,
    correct: x.correct,
    testsTaken: x.tests.size,
    avgTimeSec: x.seen ? Math.round(x.time / x.seen) : 0,
  }
}

/** Bangladesh calendar day of an ISO time, as YYYY-MM-DD. */
const dhakaDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso))

/** Everything the progress pages need, computed from the student's own attempts. */
export function computeProgress(db: Db, userId: string): ProgressReport {
  const attempts = db.attempts.filter((a) => a.userId === userId)
  const qById = new Map(db.questions.map((q) => [q.id, q]))
  const bySubject = new Map<string, Acc>()
  const byChapter = new Map<string, Acc>()
  const byTopic = new Map<string, Acc>()
  const overall = blank()
  const days = new Map<string, { answered: number; correct: number; tests: number }>()

  for (const a of attempts) {
    const day = dhakaDay(a.submittedAt)
    const d = days.get(day) ?? { answered: 0, correct: 0, tests: 0 }
    d.tests++
    for (const ans of a.answers) {
      const q = qById.get(ans.questionId)
      if (!q) continue
      for (const [map, key] of [
        [bySubject, q.subjectId],
        [byChapter, q.chapterId],
        [byTopic, q.topicId],
      ] as const) {
        const acc = map.get(key) ?? blank()
        acc.seen++
        acc.time += ans.timeSpentSec
        acc.tests.add(a.id)
        if (ans.choice !== null) {
          acc.answered++
          if (ans.isCorrect) acc.correct++
        }
        map.set(key, acc)
      }
      overall.seen++
      overall.time += ans.timeSpentSec
      if (ans.choice !== null) {
        overall.answered++
        d.answered++
        if (ans.isCorrect) {
          overall.correct++
          d.correct++
        }
      }
    }
    days.set(day, d)
  }

  const timeline: TimelinePoint[] = [...days.entries()]
    .sort(([x], [y]) => x.localeCompare(y))
    .filter(([, d]) => d.answered > 0)
    .map(([date, d]) => ({ date, accuracy: d.correct / d.answered, tests: d.tests, answered: d.answered }))

  return {
    overall: {
      accuracy: overall.answered ? overall.correct / overall.answered : null,
      answered: overall.answered,
      correct: overall.correct,
      testsTaken: attempts.length,
      avgTimeSec: overall.seen ? Math.round(overall.time / overall.seen) : 0,
    },
    subjects: db.subjects.map((s) => stat(s.id, s.name, bySubject.get(s.id))),
    chapters: db.chapters.map((c) => stat(c.id, c.name, byChapter.get(c.id), c.subjectId)),
    topics: db.topics.map((t) => stat(t.id, t.name, byTopic.get(t.id), t.chapterId)),
    timeline,
  }
}

/* Older API shapes (dashboard, subjects, chapter pages), derived from the same report. */
export const toChapterProgress = (r: ProgressReport): ChapterProgress[] =>
  r.chapters
    .filter((c) => c.accuracy !== null)
    .map((c) => ({ chapterId: c.id, accuracy: c.accuracy as number, testsTaken: c.testsTaken, mastery: masteryFromAccuracy(c.accuracy as number) }))

export const toTopicProgress = (r: ProgressReport): TopicProgress[] =>
  r.topics.filter((t) => t.accuracy !== null).map((t) => ({ topicId: t.id, accuracy: t.accuracy as number, attempted: t.answered }))

export const toSubjectProgress = (r: ProgressReport): SubjectProgress[] =>
  r.subjects.filter((s) => s.accuracy !== null).map((s) => ({ subjectId: s.id, accuracy: s.accuracy as number, testsTaken: s.testsTaken }))

/** Questions answered wrong at least once and not yet marked "শিখে ফেলেছি". */
export function computeMistakes(db: Db, userId: string, learned: string[]): Mistake[] {
  const attempts = db.attempts.filter((a) => a.userId === userId).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
  const qById = new Map(db.questions.map((q) => [q.id, q]))
  const rows = new Map<string, Mistake>()
  for (const a of attempts) {
    for (const ans of a.answers) {
      const q = qById.get(ans.questionId)
      if (!q) continue
      const existing = rows.get(q.id)
      const wrong = ans.choice !== null && !ans.isCorrect
      if (wrong) {
        rows.set(q.id, {
          question: q,
          subjectName: db.subjects.find((s) => s.id === q.subjectId)?.name ?? "",
          chapterName: db.chapters.find((c) => c.id === q.chapterId)?.name ?? "",
          topicName: db.topics.find((t) => t.id === q.topicId)?.name ?? "",
          timesWrong: (existing?.timesWrong ?? 0) + 1,
          lastWrongAt: a.submittedAt,
          fixedLater: false,
          lastChoice: ans.choice,
          attemptId: a.id,
        })
      } else if (existing && ans.isCorrect) {
        existing.fixedLater = true
      }
    }
  }
  return [...rows.values()].filter((m) => !learned.includes(m.question.id)).sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt))
}
