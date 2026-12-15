import type { OptionId, Question, QuestionOption } from "@/types/question"

const BOARD = { type: "board", board: "নমুনা বোর্ড", year: 2025 } as const
const SCHOOL = { type: "school", name: "নমুনা স্কুল" } as const
const COLLEGE = { type: "college", name: "নমুনা কলেজ" } as const
const r = String.raw

function opts(a: string, b: string, c: string, d: string): QuestionOption[] {
  return [
    { id: "a", text: a },
    { id: "b", text: b },
    { id: "c", text: c },
    { id: "d", text: d },
  ]
}

type Seed = {
  chapterId: string
  topicId: string
  text: string
  options: QuestionOption[]
  correct: OptionId
  explanation: string
  difficulty: Question["difficulty"]
  source?: Question["source"]
}

/** Sample MCQs for SSC Physics chapters 1–2 (10 each). Math uses $...$ (rendered with KaTeX). */
const seeds: Seed[] = [
  // ---- Chapter 1: ভৌত রাশি ও পরিমাপ ----
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t1", difficulty: "easy",
    text: "নিচের কোনটি মৌলিক রাশি?",
    options: opts("বল", "ভর", "বেগ", "ত্বরণ"), correct: "b",
    explanation: "ভর সাতটি মৌলিক রাশির একটি। বল, বেগ ও ত্বরণ মৌলিক রাশি থেকে পাওয়া লব্ধ রাশি।",
  },
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t2", difficulty: "easy",
    text: "দৈর্ঘ্যের SI একক কোনটি?",
    options: opts("সেন্টিমিটার", "ফুট", "মিটার", "কিলোমিটার"), correct: "c",
    explanation: "আন্তর্জাতিক পদ্ধতিতে (SI) দৈর্ঘ্যের একক মিটার (m)।",
  },
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t2", difficulty: "easy",
    text: r`$1\,\text{km}$ সমান কত?`,
    options: opts(r`$10^2\,\text{m}$`, r`$10^3\,\text{m}$`, r`$10^4\,\text{m}$`, r`$10^6\,\text{m}$`), correct: "b",
    explanation: r`কিলো মানে $10^3$, তাই $1\,\text{km} = 10^3\,\text{m} = 1000\,\text{m}$।`,
  },
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t3", difficulty: "medium",
    text: "বেগের মাত্রা কোনটি?",
    options: opts(r`$[LT^{-2}]$`, r`$[MLT^{-2}]$`, r`$[L^2T^{-1}]$`, r`$[LT^{-1}]$`), correct: "d",
    explanation: r`বেগ $= \dfrac{\text{সরণ}}{\text{সময়}}$, তাই মাত্রা $[L]/[T] = [LT^{-1}]$।`,
  },
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t4", difficulty: "medium",
    text: r`স্লাইড ক্যালিপার্সে প্রধান স্কেলের ক্ষুদ্রতম এক ঘরের মান $s$ এবং ভার্নিয়ার স্কেলের ভাগসংখ্যা $n$ হলে ভার্নিয়ার ধ্রুবক কত?`,
    options: opts(r`$\dfrac{s}{n}$`, r`$s \times n$`, r`$\dfrac{n}{s}$`, r`$s + n$`), correct: "a",
    explanation: r`ভার্নিয়ার ধ্রুবক $VC = \dfrac{s}{n}$।`,
  },
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t1", difficulty: "easy", source: SCHOOL,
    text: "নিচের কোনটি লব্ধ রাশি?",
    options: opts("দৈর্ঘ্য", "ভর", "সময়", "বল"), correct: "d",
    explanation: "বল = ভর × ত্বরণ, অর্থাৎ মৌলিক রাশি থেকে পাওয়া যায়, তাই এটি লব্ধ রাশি।",
  },
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t2", difficulty: "easy",
    text: "তড়িৎ প্রবাহের SI একক কোনটি?",
    options: opts("ভোল্ট", "অ্যাম্পিয়ার", "ওহম", "কুলম্ব"), correct: "b",
    explanation: "তড়িৎ প্রবাহ সাতটি মৌলিক রাশির একটি, এর SI একক অ্যাম্পিয়ার (A)।",
  },
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t2", difficulty: "medium", source: COLLEGE,
    text: r`$1\,\mu\text{m}$ সমান কত মিটার?`,
    options: opts(r`$10^{-3}\,\text{m}$`, r`$10^{-6}\,\text{m}$`, r`$10^{-9}\,\text{m}$`, r`$10^{-12}\,\text{m}$`), correct: "b",
    explanation: r`মাইক্রো ($\mu$) মানে $10^{-6}$, তাই $1\,\mu\text{m} = 10^{-6}\,\text{m}$।`,
  },
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t3", difficulty: "medium",
    text: "বলের মাত্রা কোনটি?",
    options: opts(r`$[MLT^{-1}]$`, r`$[MLT^{-2}]$`, r`$[ML^2T^{-2}]$`, r`$[ML^{-1}T^{-2}]$`), correct: "b",
    explanation: r`বল = ভর × ত্বরণ, তাই মাত্রা $[M] \times [LT^{-2}] = [MLT^{-2}]$।`,
  },
  {
    chapterId: "ssc-phy-1", topicId: "ssc-phy-1-t4", difficulty: "hard", source: SCHOOL,
    text: "স্ক্রু গজের লঘিষ্ঠ গণন নির্ণয়ের সূত্র কোনটি?",
    options: opts(
      "পিচ × বৃত্তাকার স্কেলের ভাগসংখ্যা",
      "বৃত্তাকার স্কেলের ভাগসংখ্যা ÷ পিচ",
      "পিচ ÷ বৃত্তাকার স্কেলের ভাগসংখ্যা",
      "পিচ + বৃত্তাকার স্কেলের ভাগসংখ্যা"
    ),
    correct: "c",
    explanation: "লঘিষ্ঠ গণন = পিচ ÷ বৃত্তাকার স্কেলের মোট ভাগসংখ্যা।",
  },

  // ---- Chapter 2: গতি ----
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t2", difficulty: "easy",
    text: "নিচের কোনটি ভেক্টর রাশি?",
    options: opts("দ্রুতি", "দূরত্ব", "সরণ", "ভর"), correct: "c",
    explanation: "সরণের মান ও দিক দুটোই আছে, তাই এটি ভেক্টর রাশি। বাকিগুলো স্কেলার।",
  },
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t3", difficulty: "easy",
    text: "ত্বরণের SI একক কোনটি?",
    options: opts("N", r`$\text{m s}^{-1}$`, r`$\text{m}^2\,\text{s}^{-1}$`, r`$\text{m s}^{-2}$`), correct: "d",
    explanation: r`ত্বরণ = বেগের পরিবর্তনের হার, তাই একক $\text{m s}^{-1} / \text{s} = \text{m s}^{-2}$।`,
  },
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t4", difficulty: "medium",
    text: r`স্থির অবস্থান থেকে $2\,\text{m s}^{-2}$ সুষম ত্বরণে চলা একটি বস্তুর $5\,\text{s}$ পরে বেগ কত?`,
    options: opts(r`$5\,\text{m s}^{-1}$`, r`$10\,\text{m s}^{-1}$`, r`$20\,\text{m s}^{-1}$`, r`$25\,\text{m s}^{-1}$`), correct: "b",
    explanation: r`$v = u + at = 0 + 2 \times 5 = 10\,\text{m s}^{-1}$।`,
  },
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t4", difficulty: "medium",
    text: r`$s = ut + \frac{1}{2}at^2$ সমীকরণে $u = 0$, $a = 4\,\text{m s}^{-2}$ এবং $t = 3\,\text{s}$ হলে $s$ কত?`,
    options: opts(r`$12\,\text{m}$`, r`$24\,\text{m}$`, r`$18\,\text{m}$`, r`$36\,\text{m}$`), correct: "c",
    explanation: r`$s = 0 + \frac{1}{2} \times 4 \times 3^2 = 18\,\text{m}$।`,
  },
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t5", difficulty: "hard",
    text: r`পৃথিবীপৃষ্ঠের কাছে মুক্তভাবে পড়ন্ত বস্তুর ত্বরণ প্রায় কত? (বাতাসের বাধা উপেক্ষা করো)`,
    options: opts(r`$98\,\text{m s}^{-2}$`, r`$8.9\,\text{m s}^{-2}$`, r`$9.8\,\text{m s}^{-2}$`, r`$10.8\,\text{m s}^{-2}$`), correct: "c",
    explanation: r`অভিকর্ষজ ত্বরণ $g \approx 9.8\,\text{m s}^{-2}$; এটি বস্তুর ভরের উপর নির্ভর করে না।`,
  },
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t2", difficulty: "medium",
    text: "সুষম দ্রুতিতে বৃত্তাকার পথে চলা বস্তুর বেগ কেমন?",
    options: opts("ধ্রুব", "পরিবর্তনশীল", "শূন্য", "অসীম"), correct: "b",
    explanation: "দ্রুতি একই থাকলেও প্রতি মুহূর্তে দিক বদলায়, তাই বেগ পরিবর্তনশীল।",
  },
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t3", difficulty: "easy", source: COLLEGE,
    text: "বেগ-সময় লেখচিত্রের ঢাল কী নির্দেশ করে?",
    options: opts("সরণ", "দ্রুতি", "ত্বরণ", "দূরত্ব"), correct: "c",
    explanation: "ঢাল = বেগের পরিবর্তন ÷ সময় = ত্বরণ।",
  },
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t4", difficulty: "medium",
    text: r`$v^2 = u^2 + 2as$ সমীকরণে $u = 0$, $a = 2\,\text{m s}^{-2}$ এবং $s = 16\,\text{m}$ হলে $v$ কত?`,
    options: opts(r`$4\,\text{m s}^{-1}$`, r`$8\,\text{m s}^{-1}$`, r`$16\,\text{m s}^{-1}$`, r`$32\,\text{m s}^{-1}$`), correct: "b",
    explanation: r`$v^2 = 0 + 2 \times 2 \times 16 = 64$, তাই $v = 8\,\text{m s}^{-1}$।`,
  },
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t2", difficulty: "easy", source: SCHOOL,
    text: r`$72\,\text{km h}^{-1}$ সমান কত $\text{m s}^{-1}$?`,
    options: opts("20", "7.2", "36", "72"), correct: "a",
    explanation: r`$72 \times \dfrac{1000}{3600} = 20\,\text{m s}^{-1}$।`,
  },
  {
    chapterId: "ssc-phy-2", topicId: "ssc-phy-2-t5", difficulty: "hard",
    text: r`স্থির অবস্থান থেকে মুক্তভাবে পড়ন্ত বস্তু $2\,\text{s}$-এ কত দূরত্ব অতিক্রম করে? ($g = 9.8\,\text{m s}^{-2}$)`,
    options: opts(r`$9.8\,\text{m}$`, r`$39.2\,\text{m}$`, r`$4.9\,\text{m}$`, r`$19.6\,\text{m}$`), correct: "d",
    explanation: r`$h = \frac{1}{2}gt^2 = \frac{1}{2} \times 9.8 \times 2^2 = 19.6\,\text{m}$।`,
  },
]

export const questions: Question[] = seeds.map(({ source, ...s }, i) => ({
  id: `q-${i + 1}`,
  level: "ssc",
  subjectId: "ssc-phy",
  source: source ?? BOARD,
  createdAt: "2026-06-01T10:00:00+06:00",
  ...s,
}))
