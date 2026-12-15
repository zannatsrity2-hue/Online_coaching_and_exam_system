import type { Chapter, Subject, Topic } from "@/types/syllabus"
import { toBnDigits } from "@/lib/bn"

/** Chapter titles for SSC Physics; other subjects use clearly-marked sample chapters. */
const SSC_PHYSICS_CHAPTERS = [
  "ভৌত রাশি ও পরিমাপ",
  "গতি",
  "বল",
  "কাজ, ক্ষমতা ও শক্তি",
  "পদার্থের অবস্থা ও চাপ",
  "বস্তুর উপর তাপের প্রভাব",
  "তরঙ্গ ও শব্দ",
  "আলোর প্রতিফলন",
  "আলোর প্রতিসরণ",
  "স্থির তড়িৎ",
  "চল তড়িৎ",
  "তড়িতের চৌম্বক ক্রিয়া",
  "আধুনিক পদার্থবিজ্ঞান ও ইলেকট্রনিক্স",
  "জীবন বাঁচাতে পদার্থবিজ্ঞান",
]

const KNOWN_TOPICS: Record<string, string[]> = {
  "ssc-phy-1": ["ভৌত রাশি", "এককের আন্তর্জাতিক পদ্ধতি", "মাত্রা", "পরিমাপের যন্ত্রপাতি"],
  "ssc-phy-2": ["স্থিতি ও গতি", "দ্রুতি ও বেগ", "ত্বরণ", "গতির সমীকরণ", "পড়ন্ত বস্তু"],
}

const subjectSeeds: (Omit<Subject, "chapterCount"> & { chapters?: string[]; sampleChapters?: number })[] = [
  { id: "ssc-phy", level: "ssc", name: "পদার্থবিজ্ঞান", icon: "atom", chapters: SSC_PHYSICS_CHAPTERS },
  { id: "ssc-chem", level: "ssc", name: "রসায়ন", icon: "flask-conical", sampleChapters: 8 },
  { id: "ssc-bio", level: "ssc", name: "জীববিজ্ঞান", icon: "leaf", sampleChapters: 8 },
  { id: "ssc-hmath", level: "ssc", name: "উচ্চতর গণিত", icon: "sigma", sampleChapters: 8 },
  { id: "ssc-math", level: "ssc", name: "সাধারণ গণিত", icon: "calculator", sampleChapters: 8 },
  { id: "ssc-ict", level: "ssc", name: "তথ্য ও যোগাযোগ প্রযুক্তি", icon: "monitor", sampleChapters: 6 },
  { id: "hsc-phy1", level: "hsc", name: "পদার্থবিজ্ঞান ১ম পত্র", icon: "atom", sampleChapters: 8 },
  { id: "hsc-chem1", level: "hsc", name: "রসায়ন ১ম পত্র", icon: "flask-conical", sampleChapters: 5 },
  { id: "hsc-bio1", level: "hsc", name: "জীববিজ্ঞান ১ম পত্র", icon: "leaf", sampleChapters: 8 },
  { id: "hsc-hmath1", level: "hsc", name: "উচ্চতর গণিত ১ম পত্র", icon: "sigma", sampleChapters: 8 },
  { id: "hsc-ict", level: "hsc", name: "তথ্য ও যোগাযোগ প্রযুক্তি", icon: "monitor", sampleChapters: 6 },
]

export const chapters: Chapter[] = []
export const topics: Topic[] = []

export const subjects: Subject[] = subjectSeeds.map(({ chapters: names, sampleChapters, ...s }) => {
  const list = names ?? Array.from({ length: sampleChapters ?? 6 }, (_, i) => `নমুনা অধ্যায় ${toBnDigits(i + 1)}`)
  list.forEach((name, i) => {
    const id = `${s.id}-${i + 1}`
    const topicNames = KNOWN_TOPICS[id] ?? ["নমুনা টপিক ১", "নমুনা টপিক ২", "নমুনা টপিক ৩"]
    topicNames.forEach((t, ti) => topics.push({ id: `${id}-t${ti + 1}`, chapterId: id, name: t }))
    chapters.push({ id, subjectId: s.id, number: i + 1, name, topicCount: topicNames.length })
  })
  return { ...s, chapterCount: list.length }
})
