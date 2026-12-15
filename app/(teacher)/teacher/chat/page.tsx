import type { Metadata } from "next"
import { ChatView } from "@/components/chat/chat-view"

export const metadata: Metadata = { title: "ব্যাচ চ্যাট" }

export default function TeacherChatPage() {
  return (
    <>
      <h1 className="sr-only">ব্যাচ চ্যাট</h1>
      <ChatView className="h-[calc(100dvh-4rem-3rem)] lg:h-[calc(100dvh-4rem-4rem)]" />
    </>
  )
}
