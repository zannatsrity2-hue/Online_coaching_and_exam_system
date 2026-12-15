import type { Metadata } from "next"
import { SyllabusEditorView } from "@/components/admin/syllabus-editor"

export const metadata: Metadata = { title: "সিলেবাস" }

export default function AdminSyllabusPage() {
  return <SyllabusEditorView />
}
