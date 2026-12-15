import type { PublicContent } from "@/types/site"
import type { ChapterProgress, SubjectProgress, TopicProgress } from "@/types/syllabus"
import { masteryFromAccuracy } from "@/lib/mastery"
import { chapters } from "./syllabus"

/**
 * Home-page content. Values are placeholders ("০০০+", "শিক্ষকের নাম") until the admin fills them in.
 * Testimonials stay empty on purpose: the section hides until real ones exist.
 */
export const publicContent: PublicContent = {
  stats: [
    { id: "questions", value: "০০০+", label: "প্রশ্ন" },
    { id: "students", value: "০০০+", label: "শিক্ষার্থী" },
    { id: "exams", value: "০০০+", label: "পরীক্ষা নেওয়া হয়েছে" },
  ],
  teachers: [
    { id: "t-1", name: "শিক্ষকের নাম", subject: "পদার্থবিজ্ঞান", institution: "প্রতিষ্ঠানের নাম" },
    { id: "t-2", name: "শিক্ষকের নাম", subject: "রসায়ন", institution: "প্রতিষ্ঠানের নাম" },
    { id: "t-3", name: "শিক্ষকের নাম", subject: "উচ্চতর গণিত", institution: "প্রতিষ্ঠানের নাম" },
    { id: "t-4", name: "শিক্ষকের নাম", subject: "জীববিজ্ঞান", institution: "প্রতিষ্ঠানের নাম" },
  ],
  testimonials: [],
  faq: [
    { id: "f-1", question: "কীভাবে রেজিস্ট্রেশন করবো?", answer: "“ফ্রি রেজিস্টার” বোতামে চাপ দিয়ে নাম, মোবাইল নম্বর আর পাসওয়ার্ড দাও। পরের ধাপে স্তর (SSC বা HSC), পরীক্ষার বছর আর প্রতিষ্ঠানের নাম দিলেই অ্যাকাউন্ট তৈরি। কোচিংয়ের ব্যাচ কোড থাকলে সেটাও দিতে পারো।" },
    { id: "f-2", question: "এটা কি ফ্রি?", answer: "নমুনা উত্তর: ফি ও প্যাকেজের তথ্য এখানে বসবে।" },
    { id: "f-3", question: "লাইভ পরীক্ষা কখন হয়?", answer: "প্রতিটি লাইভ পরীক্ষার তারিখ, সময় আর প্রশ্নসংখ্যা “লাইভ পরীক্ষা” অংশে আগেই দেওয়া থাকে। নির্ধারিত সময়ে পরীক্ষা শুরু হয় এবং একবারই দেওয়া যায়।" },
    { id: "f-4", question: "ফলাফল কোথায় দেখবো?", answer: "জমা দেওয়ার সাথে সাথে ফলাফল পেজে স্কোর, নির্ভুলতা, সঠিক উত্তর আর ব্যাখ্যা দেখা যায়। আগের সব পরীক্ষার ফলাফল “পরীক্ষার ইতিহাস”-এ জমা থাকে।" },
    { id: "f-5", question: "নির্ভুলতা কীভাবে হিসাব হয়?", answer: "যে প্রশ্নগুলোর উত্তর দিয়েছো তার মধ্যে কতগুলো সঠিক, সেই অনুপাতই নির্ভুলতা। অধ্যায়ের নির্ভুলতা ৮০% বা বেশি হলে “শক্তিশালী”, ৫০–৭৯% হলে “মাঝারি”, আর ৫০%-এর কম হলে “দুর্বল” দেখায়।" },
    { id: "f-6", question: "কোনো প্রশ্ন না বুঝলে কী করবো?", answer: "ফলাফল পেজে প্রতিটি প্রশ্নের নিচে “সন্দেহ জিজ্ঞেস করো” বোতাম আছে। শিক্ষক উত্তর দিলে নোটিফিকেশন পাবে।" },
    { id: "f-7", question: "ভুল প্রশ্নগুলো আবার অনুশীলন করা যায়?", answer: "হ্যাঁ। সব ভুল প্রশ্ন বিষয় ও অধ্যায় অনুযায়ী “ভুলের খাতা”-য় জমা থাকে। “শুধু ভুলগুলো আবার দাও” চাপলে সেগুলো দিয়ে নতুন পরীক্ষা তৈরি হয়।" },
  ],
}

/** Demo student's progress. Deterministic so screens look the same on every reload. */
export function buildChapterProgress(): ChapterProgress[] {
  return chapters
    .filter((c) => c.subjectId === "ssc-phy")
    .slice(0, 6)
    .map((c, i) => {
      const accuracy = [0.8, 0.6, 0.42, 0.75, 0.55, 0.9][i]
      return { chapterId: c.id, accuracy, testsTaken: [3, 2, 1, 2, 1, 4][i], mastery: masteryFromAccuracy(accuracy) }
    })
}

export function buildTopicProgress(): TopicProgress[] {
  return [
    { topicId: "ssc-phy-1-t3", accuracy: 0.33, attempted: 6 },
    { topicId: "ssc-phy-2-t4", accuracy: 0.4, attempted: 10 },
    { topicId: "ssc-phy-2-t5", accuracy: 0.5, attempted: 4 },
    { topicId: "ssc-phy-1-t1", accuracy: 0.85, attempted: 7 },
  ]
}

export function buildSubjectProgress(): SubjectProgress[] {
  return [
    { subjectId: "ssc-phy", accuracy: 0.68, testsTaken: 13 },
    { subjectId: "ssc-chem", accuracy: 0.54, testsTaken: 4 },
    { subjectId: "ssc-hmath", accuracy: 0.47, testsTaken: 3 },
  ]
}
