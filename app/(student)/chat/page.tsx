import type { Metadata } from "next"
import { ChatView } from "@/components/chat/chat-view"

export const metadata: Metadata = { title: "ব্যাচ চ্যাট" }

export default function StudentChatPage() {
  return (
    <div className="container-site py-4 lg:py-6">
      <h1 className="sr-only">ব্যাচ চ্যাট</h1>
      {/* Fills the screen between the top bar and the mobile tab bar. */}
      <ChatView className="h-[calc(100dvh-4rem-4rem-2rem-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-4rem-3rem)]" />
    </div>
  )
}
