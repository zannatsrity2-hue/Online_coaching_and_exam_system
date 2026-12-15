import type { Metadata } from "next"
import { BatchesManageView } from "@/components/admin/batches-manage"

export const metadata: Metadata = { title: "ব্যাচ ও ভর্তি" }

export default function AdminBatchesPage() {
  return <BatchesManageView />
}
