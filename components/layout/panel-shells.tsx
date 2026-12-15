"use client"

import {
  ChartColumn,
  ClipboardList,
  LayoutDashboard,
  ListTree,
  Megaphone,
  MessageCircleQuestion,
  MessagesSquare,
  Settings,
  ShieldAlert,
  SquareLibrary,
  Users,
  UsersRound,
  Video,
} from "lucide-react"
import { DashboardShell, type SideNavItem } from "./dashboard-shell"

const teacherNav: SideNavItem[] = [
  { href: "/teacher/dashboard", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { href: "/teacher/questions", label: "প্রশ্নব্যাংক", icon: SquareLibrary },
  { href: "/teacher/exams", label: "পরীক্ষা", icon: ClipboardList },
  { href: "/teacher/doubts", label: "সন্দেহ", icon: MessageCircleQuestion },
  { href: "/teacher/videos", label: "ভিডিও ক্লাস", icon: Video },
  { href: "/teacher/chat", label: "ব্যাচ চ্যাট", icon: MessagesSquare },
  { href: "/teacher/notices", label: "নোটিশ", icon: Megaphone },
]

const adminNav: SideNavItem[] = [
  { href: "/admin/dashboard", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { href: "/admin/users", label: "ব্যবহারকারী", icon: Users },
  { href: "/admin/batches", label: "ব্যাচ ও ভর্তি", icon: UsersRound },
  { href: "/admin/syllabus", label: "সিলেবাস", icon: ListTree },
  { href: "/admin/notices", label: "নোটিশ", icon: Megaphone },
  { href: "/admin/reports", label: "রিপোর্ট", icon: ChartColumn },
  { href: "/admin/moderation", label: "চ্যাট মডারেশন", icon: ShieldAlert },
  { href: "/admin/settings", label: "সাইট সেটিংস", icon: Settings },
]

export function TeacherShell({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell
      panelLabel="শিক্ষক প্যানেল"
      homeHref="/teacher/dashboard"
      nav={teacherNav}
      notificationsHref="/teacher/notifications"
      profileHref="/teacher/profile"
      searchPlaceholder="প্রশ্ন খুঁজুন…"
      searchHref="/teacher/questions"
    >
      {children}
    </DashboardShell>
  )
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell
      panelLabel="অ্যাডমিন প্যানেল"
      homeHref="/admin/dashboard"
      nav={adminNav}
      profileHref="/admin/settings"
      searchPlaceholder="ব্যবহারকারী বা ব্যাচ খুঁজুন…"
      searchHref="/admin/users"
    >
      {children}
    </DashboardShell>
  )
}
