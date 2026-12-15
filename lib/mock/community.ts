import type { Leaderboard, LeaderboardPeriod } from "@/types/leaderboard"
import type { Notification } from "@/types/notification"
import type { ChatRoom, Message } from "@/types/chat"
import type { Doubt } from "@/types/doubt"
import type { Video } from "@/types/video"
import { demoUsers, placeholderStudents } from "./users"
import { ago, DAY, HOUR, MIN } from "./time"

/** Deterministic placeholder scores per period; the demo student sits outside the top 10 on purpose. */
export function buildLeaderboard(period: LeaderboardPeriod): Leaderboard {
  const base = period === "daily" ? 40 : period === "weekly" ? 260 : 1040
  const entries = placeholderStudents.slice(0, 20).map((s, i) => ({
    rank: i + 1,
    userId: s.id,
    name: s.name,
    institution: s.institution,
    score: Math.round(base * (1 - i * 0.035)),
    accuracy: Math.max(0.45, 0.96 - i * 0.022),
  }))
  const me = {
    rank: period === "daily" ? 14 : 23,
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

export const chatRooms: ChatRoom[] = [
  { id: "r-ssc27-a", batchId: "b-ssc27-a", name: "SSC ২০২৭ — ব্যাচ ক", unread: 2, locked: false },
  { id: "r-hsc27-a", batchId: "b-hsc27-a", name: "HSC ২০২৭ — ব্যাচ ক", unread: 0, locked: false },
]

export function buildMessages(): Message[] {
  return [
    { id: "m-1", roomId: "r-ssc27-a", senderId: demoUsers.teacher.id, senderName: demoUsers.teacher.name, senderRole: "teacher", text: "নমুনা বার্তা: আগামীকালের লাইভ পরীক্ষার সিলেবাস অধ্যায় ১ ও ২।", createdAt: ago(3 * HOUR) },
    { id: "m-2", roomId: "r-ssc27-a", senderId: "u-s-2", senderName: "শিক্ষার্থী ০১", senderRole: "student", text: "নমুনা বার্তা: ধন্যবাদ।", createdAt: ago(2 * HOUR) },
    { id: "m-3", roomId: "r-ssc27-a", senderId: "u-s-4", senderName: "শিক্ষার্থী ০৩", senderRole: "student", text: "নমুনা বার্তা: গতির সমীকরণ থেকে কয়টা প্রশ্ন আসবে?", createdAt: ago(40 * MIN) },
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
  ]
}

export const videos: Video[] = [
  { id: "v-1", title: "ভৌত রাশি ও পরিমাপ — নমুনা ক্লাস", youtubeId: "", subjectId: "ssc-phy", chapterId: "ssc-phy-1", batchIds: ["b-ssc27-a"], teacherId: demoUsers.teacher.id, teacherName: demoUsers.teacher.name, notes: "নমুনা নোট: ক্লাসের মূল বিষয়গুলো এখানে থাকবে।", durationSec: 42 * 60, watched: true, createdAt: ago(10 * DAY) },
  { id: "v-2", title: "গতি — নমুনা ক্লাস", youtubeId: "", subjectId: "ssc-phy", chapterId: "ssc-phy-2", batchIds: ["b-ssc27-a"], teacherId: demoUsers.teacher.id, teacherName: demoUsers.teacher.name, notes: "নমুনা নোট।", durationSec: 55 * 60, watched: false, createdAt: ago(6 * DAY) },
  { id: "v-3", title: "বল — নমুনা ক্লাস", youtubeId: "", subjectId: "ssc-phy", chapterId: "ssc-phy-3", batchIds: ["b-ssc27-a"], teacherId: demoUsers.teacher.id, teacherName: demoUsers.teacher.name, notes: "নমুনা নোট।", durationSec: 48 * 60, watched: false, createdAt: ago(2 * DAY) },
]
