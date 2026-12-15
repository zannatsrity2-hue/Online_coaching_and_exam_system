import type { Leaderboard, LeaderboardPeriod } from "@/types/leaderboard"
import type { Notification } from "@/types/notification"
import type { ChatRoom, Message } from "@/types/chat"
import type { Doubt } from "@/types/doubt"
import type { Video } from "@/types/video"
import type { Notice } from "@/types/admin"
import { demoUsers, placeholderStudents } from "./users"
import { ago, DAY, HOUR, MIN } from "./time"

/** Small string hash so each filter combination gets its own (stable) placeholder ranking. */
function hash(s: string): number {
  let h = 2166136261
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

/** Deterministic placeholder scores per period and filter; the demo student sits outside the top 10 on purpose. */
export function buildLeaderboard(period: LeaderboardPeriod, filterKey = ""): Leaderboard {
  const base = period === "daily" ? 40 : period === "weekly" ? 260 : 1040
  const seed = hash(`${period}|${filterKey}`)
  const pool = placeholderStudents.slice(0, 20)
  // Rotate who leads based on the filter, so switching filters visibly changes the board.
  const shift = filterKey.replace(/\|/g, "") ? seed % pool.length : 0
  const order = [...pool.slice(shift), ...pool.slice(0, shift)]
  const entries = order.map((s, i) => ({
    rank: i + 1,
    userId: s.id,
    name: s.name,
    institution: s.institution,
    score: Math.round(base * (1 - i * 0.035)),
    accuracy: Math.max(0.45, 0.96 - i * 0.022),
  }))
  const me = {
    rank: period === "daily" ? 14 : 11 + (seed % 15),
    userId: demoUsers.student.id,
    name: demoUsers.student.name,
    institution: demoUsers.student.institution,
    score: Math.round(base * 0.55),
    accuracy: 0.68,
  }
  return { period, entries, me }
}

export function buildNotifications(): Notification[] {
  return [
    { id: "n-1", type: "exam", title: "লাইভ পরীক্ষা চলছে", body: "সাপ্তাহিক লাইভ পরীক্ষা — পদার্থবিজ্ঞান (নমুনা) শুরু হয়েছে।", href: "/live-exams", createdAt: ago(5 * MIN), read: false },
    { id: "n-2", type: "result", title: "ফলাফল প্রকাশিত", body: "কুইক টেস্ট — গতি: তোমার ফলাফল দেখো।", href: "/results/at-2", createdAt: ago(2 * DAY), read: false },
    { id: "n-3", type: "doubt", title: "সন্দেহের উত্তর এসেছে", body: "শিক্ষক তোমার প্রশ্নের উত্তর দিয়েছেন।", href: "/doubts/d-1", createdAt: ago(3 * HOUR), read: false },
    { id: "n-4", type: "notice", title: "নোটিশ", body: "নমুনা নোটিশ: পরের সপ্তাহের ক্লাস রুটিন প্রকাশিত হয়েছে।", href: "/notifications", createdAt: ago(1 * DAY + 2 * HOUR), read: true },
    { id: "n-5", type: "chat", title: "ব্যাচ চ্যাটে নতুন বার্তা", body: "SSC ২০২৭ — ব্যাচ ক", href: "/chat", createdAt: ago(4 * DAY), read: true },
  ]
}

/** Teachers get their own feed: new doubts, submissions, notices. */
export function buildTeacherNotifications(): Notification[] {
  return [
    { id: "tn-1", type: "doubt", title: "নতুন সন্দেহ", body: "শিক্ষার্থীর নাম: গতি অধ্যায়ের একটি প্রশ্ন নিয়ে সন্দেহ জানিয়েছে।", href: "/teacher/doubts", createdAt: ago(5 * HOUR), read: false },
    { id: "tn-2", type: "exam", title: "লাইভ পরীক্ষা চলছে", body: "সাপ্তাহিক লাইভ পরীক্ষা — পদার্থবিজ্ঞান (নমুনা) শুরু হয়েছে।", href: "/teacher/exams", createdAt: ago(5 * MIN), read: false },
    { id: "tn-3", type: "result", title: "পরীক্ষার রিপোর্ট তৈরি", body: "গত সপ্তাহের লাইভ পরীক্ষার রিপোর্ট দেখা যাবে।", href: "/teacher/exams", createdAt: ago(5 * DAY), read: true },
    { id: "tn-4", type: "notice", title: "নোটিশ", body: "নমুনা নোটিশ: শিক্ষক মিটিং বৃহস্পতিবার।", href: "/teacher/notifications", createdAt: ago(2 * DAY), read: true },
  ]
}

export const chatRooms: ChatRoom[] = [
  { id: "r-ssc27-a", batchId: "b-ssc27-a", name: "SSC ২০২৭ — ব্যাচ ক", unread: 2, locked: false },
  { id: "r-hsc27-a", batchId: "b-hsc27-a", name: "HSC ২০২৭ — ব্যাচ ক", unread: 0, locked: false },
]

export function buildMessages(): Message[] {
  return [
    { id: "m-1", roomId: "r-ssc27-a", senderId: demoUsers.teacher.id, senderName: demoUsers.teacher.name, senderRole: "teacher", text: "নমুনা বার্তা: আগামীকালের লাইভ পরীক্ষার সিলেবাস অধ্যায় ১ ও ২।", createdAt: ago(3 * HOUR) },
    { id: "m-2", roomId: "r-ssc27-a", senderId: "u-s-2", senderName: "শিক্ষার্থী ০১", senderRole: "student", text: "নমুনা বার্তা: ধন্যবাদ।", createdAt: ago(2 * HOUR) },
    { id: "m-3", roomId: "r-ssc27-a", senderId: "u-s-4", senderName: "শিক্ষার্থী ০৩", senderRole: "student", text: "নমুনা বার্তা: গতির সমীকরণ থেকে কয়টা প্রশ্ন আসবে?", createdAt: ago(40 * MIN) },
    // Sample reported messages for admin chat moderation (Phase 5).
    { id: "m-4", roomId: "r-ssc27-a", senderId: "u-s-6", senderName: "শিক্ষার্থী ০৫", senderRole: "student", text: "নমুনা রিপোর্ট করা বার্তা: পড়ার বিষয়ের বাইরে একটা লিংক।", createdAt: ago(25 * MIN), reported: true },
    { id: "m-5", roomId: "r-hsc27-a", senderId: "u-t-2", senderName: "শিক্ষক ০২", senderRole: "teacher", text: "নমুনা বার্তা: রসায়নের ক্লাস কাল সকাল ১০টায়।", createdAt: ago(5 * HOUR) },
    { id: "m-6", roomId: "r-hsc27-a", senderId: "u-s-3", senderName: "শিক্ষার্থী ০২", senderRole: "student", text: "নমুনা বার্তা: ঠিক আছে স্যার।", createdAt: ago(4 * HOUR) },
    { id: "m-7", roomId: "r-hsc27-a", senderId: "u-s-5", senderName: "শিক্ষার্থী ০৪", senderRole: "student", text: "নমুনা রিপোর্ট করা বার্তা: অন্য শিক্ষার্থীকে নিয়ে অভদ্র মন্তব্য।", createdAt: ago(3 * HOUR), reported: true },
    { id: "m-8", roomId: "r-hsc27-a", senderId: "u-s-7", senderName: "শিক্ষার্থী ০৬", senderRole: "student", text: "নমুনা বার্তা: এভাবে বলো না।", createdAt: ago(2 * HOUR + 50 * MIN) },
  ]
}

export function buildDoubts(): Doubt[] {
  return [
    {
      id: "d-1", studentId: demoUsers.student.id, studentName: demoUsers.student.name,
      questionId: "q-14", attemptId: "at-2", subjectId: "ssc-phy", chapterId: "ssc-phy-2",
      text: "নমুনা প্রশ্ন: এখানে ১/২ কেন গুণ করা হলো?", status: "answered",
      replies: [{ id: "dr-1", authorId: demoUsers.teacher.id, authorName: demoUsers.teacher.name, authorRole: "teacher", text: "নমুনা উত্তর: সুষম ত্বরণে গড় বেগ = আদি ও শেষ বেগের গড়, সেখান থেকেই ১/২ আসে।", createdAt: ago(3 * HOUR) }],
      createdAt: ago(1 * DAY),
    },
    {
      id: "d-2", studentId: demoUsers.student.id, studentName: demoUsers.student.name,
      questionId: "q-4", attemptId: "at-1", subjectId: "ssc-phy", chapterId: "ssc-phy-1",
      text: "নমুনা প্রশ্ন: মাত্রা আর একক কি একই জিনিস?", status: "open", replies: [], createdAt: ago(5 * HOUR),
    },
    {
      id: "d-3", studentId: "u-s-2", studentName: "শিক্ষার্থী ০১",
      questionId: "q-5", subjectId: "ssc-phy", chapterId: "ssc-phy-1",
      text: "নমুনা প্রশ্ন: ভার্নিয়ার ধ্রুবক বের করতে কেন ভাগ করি?", status: "open", replies: [], createdAt: ago(2 * DAY),
    },
    {
      id: "d-4", studentId: "u-s-4", studentName: "শিক্ষার্থী ০৩",
      questionId: "q-16", subjectId: "ssc-phy", chapterId: "ssc-phy-2",
      text: "নমুনা প্রশ্ন: দ্রুতি একই থাকলে বেগ কীভাবে বদলায়?", status: "open", replies: [], createdAt: ago(1 * DAY + 3 * HOUR),
    },
  ]
}

export const videos: Video[] = [
  { id: "v-1", title: "ভৌত রাশি ও পরিমাপ — নমুনা ক্লাস", youtubeId: "", subjectId: "ssc-phy", chapterId: "ssc-phy-1", batchIds: ["b-ssc27-a"], teacherId: demoUsers.teacher.id, teacherName: demoUsers.teacher.name, notes: "নমুনা নোট: ক্লাসের মূল বিষয়গুলো এখানে থাকবে।", durationSec: 42 * 60, watched: true, createdAt: ago(10 * DAY) },
  { id: "v-2", title: "গতি — নমুনা ক্লাস", youtubeId: "", subjectId: "ssc-phy", chapterId: "ssc-phy-2", batchIds: ["b-ssc27-a"], teacherId: demoUsers.teacher.id, teacherName: demoUsers.teacher.name, notes: "নমুনা নোট।", durationSec: 55 * 60, watched: false, createdAt: ago(6 * DAY) },
  { id: "v-3", title: "বল — নমুনা ক্লাস", youtubeId: "", subjectId: "ssc-phy", chapterId: "ssc-phy-3", batchIds: ["b-ssc27-a"], teacherId: demoUsers.teacher.id, teacherName: demoUsers.teacher.name, notes: "নমুনা নোট।", durationSec: 48 * 60, watched: false, createdAt: ago(2 * DAY) },
]

/** Sample notices already sent by the admin (Phase 5). */
export function buildNotices(): Notice[] {
  return [
    {
      id: "notice-1", title: "নমুনা নোটিশ: শীতকালীন ছুটি", body: "নমুনা লেখা: ছুটির তারিখ ও ক্লাসের সময়সূচি এখানে বসবে।",
      audience: { kind: "all" }, sendAt: ago(2 * DAY), authorId: demoUsers.admin.id, authorName: demoUsers.admin.name, authorRole: "admin", createdAt: ago(2 * DAY),
    },
    {
      id: "notice-2", title: "নমুনা নোটিশ: মডেল টেস্টের রেজিস্ট্রেশন", body: "নমুনা লেখা: SSC ব্যাচের মডেল টেস্টে অংশ নিতে লাইভ পরীক্ষা পেজ থেকে রেজিস্টার করো।",
      audience: { kind: "batches", batchIds: ["b-ssc27-a"] }, sendAt: ago(6 * HOUR), authorId: demoUsers.teacher.id, authorName: demoUsers.teacher.name, authorRole: "teacher", createdAt: ago(6 * HOUR),
    },
  ]
}
