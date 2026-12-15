import type { Batch, Role, User } from "@/types/user"
import { toBnDigits } from "@/lib/bn"

/** One demo account per role (used by the "ডেমো হিসেবে দেখো" switch). Names are placeholders. */
export const demoUsers: Record<Role, User> = {
  student: {
    id: "u-student-1",
    name: "শিক্ষার্থীর নাম",
    role: "student",
    phone: "01XXXXXXXXX",
    institution: "প্রতিষ্ঠানের নাম",
    batchIds: ["b-ssc27-a"],
    level: "ssc",
    examYear: 2027,
    showOnLeaderboard: true,
    createdAt: "2026-03-01T10:00:00+06:00",
  },
  teacher: {
    id: "u-teacher-1",
    name: "শিক্ষকের নাম",
    role: "teacher",
    phone: "01XXXXXXXXX",
    institution: "প্রতিষ্ঠানের নাম",
    batchIds: ["b-ssc27-a", "b-hsc27-a"],
    subjectIds: ["ssc-phy", "hsc-phy1"],
    showOnLeaderboard: false,
    createdAt: "2026-01-10T10:00:00+06:00",
  },
  admin: {
    id: "u-admin-1",
    name: "অ্যাডমিনের নাম",
    role: "admin",
    phone: "01XXXXXXXXX",
    batchIds: [],
    showOnLeaderboard: false,
    createdAt: "2026-01-01T10:00:00+06:00",
  },
}

/** Placeholder classmates for leaderboards and teacher tables. */
export const placeholderStudents: User[] = Array.from({ length: 30 }, (_, i) => ({
  id: `u-s-${i + 2}`,
  name: `শিক্ষার্থী ${toBnDigits(String(i + 1).padStart(2, "0"))}`,
  role: "student" as const,
  phone: "01XXXXXXXXX",
  institution: "প্রতিষ্ঠানের নাম",
  batchIds: [i % 2 ? "b-hsc27-a" : "b-ssc27-a"],
  level: i % 2 ? ("hsc" as const) : ("ssc" as const),
  examYear: 2027,
  showOnLeaderboard: true,
  createdAt: "2026-03-01T10:00:00+06:00",
}))

/** Two more placeholder teachers so the admin can assign teachers to batches. */
export const placeholderTeachers: User[] = [
  { id: "u-t-2", name: "শিক্ষক ০২", role: "teacher", phone: "01XXXXXXXXX", institution: "প্রতিষ্ঠানের নাম", batchIds: ["b-hsc27-a"], subjectIds: ["hsc-chem1"], showOnLeaderboard: false, createdAt: "2026-02-01T10:00:00+06:00" },
  { id: "u-t-3", name: "শিক্ষক ০৩", role: "teacher", phone: "01XXXXXXXXX", institution: "প্রতিষ্ঠানের নাম", batchIds: [], subjectIds: ["ssc-hmath", "ssc-math"], showOnLeaderboard: false, createdAt: "2026-02-15T10:00:00+06:00" },
]

export const batches: Batch[] = [
  {
    id: "b-ssc27-a",
    name: "SSC ২০২৭ — ব্যাচ ক",
    code: "SSC27A",
    level: "ssc",
    teacherIds: ["u-teacher-1"],
    studentIds: ["u-student-1", ...placeholderStudents.filter((s) => s.level === "ssc").map((s) => s.id)],
    createdAt: "2026-03-01T10:00:00+06:00",
  },
  {
    id: "b-hsc27-a",
    name: "HSC ২০২৭ — ব্যাচ ক",
    code: "HSC27A",
    level: "hsc",
    teacherIds: ["u-teacher-1", "u-t-2"],
    studentIds: placeholderStudents.filter((s) => s.level === "hsc").map((s) => s.id),
    createdAt: "2026-05-01T10:00:00+06:00",
  },
]
