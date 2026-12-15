"use client"

import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { BellOff, ChevronLeft, Flag, ImagePlus, Lock, MoreVertical, Send, Smile, X } from "lucide-react"
import { EmptyState, ErrorState, ListSkeleton } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useAuth } from "@/components/providers"
import { useChatRoom } from "./use-chat-room"
import { api } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import { formatBnDateTime, formatBnRelative, formatBnTime, toBnDigits } from "@/lib/bn"
import { cn } from "@/lib/utils"
import type { ChatRoom, Message } from "@/types/chat"

const EMOJIS = ["😀", "😂", "😊", "😍", "🤔", "😮", "😢", "😅", "👍", "👏", "🙏", "💯", "🔥", "✅", "❌", "📚", "✏️", "📝", "💡", "⏰", "🎯", "🙌", "👌", "❤️"]
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const MAX_TEXT = 1000

/* ------------------------------------------------------------------ */
/* One message                                                          */
/* ------------------------------------------------------------------ */
function Bubble({ m, mine, onReport }: { m: Message; mine: boolean; onReport: () => void }) {
  const teacher = m.senderRole === "teacher"
  const pending = m.id.startsWith("tmp-")
  return (
    <li className={cn("flex gap-2", mine ? "justify-end" : "justify-start")}>
      <article
        aria-label={`${mine ? "তুমি" : m.senderName}${teacher ? " (শিক্ষক)" : ""}`}
        className={cn(
          "max-w-[85%] space-y-1 rounded-card px-3.5 py-2.5 sm:max-w-[70%]",
          mine ? "rounded-br-sm bg-ink text-white" : "rounded-bl-sm bg-surface shadow-card",
          pending && "opacity-70"
        )}
      >
        {!mine && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-heading font-semibold">{m.senderName}</span>
            {teacher && <span className="rounded-full bg-orange-tint px-1.5 py-px font-semibold text-orange-text">শিক্ষক</span>}
          </p>
        )}
        {m.imageUrl && (
          // User-uploaded image (data URL in mock mode, storage URL later).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.imageUrl} alt="পাঠানো ছবি" className="max-h-64 rounded-btn object-contain" />
        )}
        {m.text && <p className="text-[15px] break-words whitespace-pre-wrap">{m.text}</p>}
        <p className={cn("flex items-center gap-2 text-[11px]", mine ? "justify-end text-white/70" : "text-ink-2")}>
          <time dateTime={m.createdAt}>{pending ? "পাঠানো হচ্ছে…" : formatBnTime(m.createdAt)}</time>
          {m.reported && <span className="font-semibold text-danger">রিপোর্ট করা হয়েছে</span>}
        </p>
      </article>
      {!mine && !m.reported && !pending && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="self-center text-ink-2" aria-label={`${m.senderName}-এর বার্তার অপশন`}>
              <MoreVertical aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem variant="destructive" onSelect={onReport}>
              <Flag aria-hidden="true" /> রিপোর্ট করো
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  )
}

/* ------------------------------------------------------------------ */
/* Composer: text, emoji, image                                         */
/* ------------------------------------------------------------------ */
function Composer({ disabled, onSend }: { disabled: boolean; onSend: (input: { text: string; imageUrl?: string }) => void }) {
  const [text, setText] = React.useState("")
  const [image, setImage] = React.useState<string | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const areaRef = React.useRef<HTMLTextAreaElement>(null)
  const canSend = !disabled && (text.trim().length > 0 || !!image) && text.length <= MAX_TEXT

  function submit() {
    if (!canSend) return
    onSend({ text: text.trim(), imageUrl: image ?? undefined })
    setText("")
    setImage(null)
    areaRef.current?.focus()
  }

  function pickImage(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith("image/")) return toast.error("শুধু ছবি পাঠানো যাবে")
    if (file.size > MAX_IMAGE_BYTES) return toast.error("ছবি ২ MB-এর কম হতে হবে")
    const reader = new FileReader()
    reader.onload = () => setImage(typeof reader.result === "string" ? reader.result : null)
    reader.readAsDataURL(file)
  }

  function addEmoji(e: string) {
    const el = areaRef.current
    if (!el) return setText((t) => t + e)
    const start = el.selectionStart ?? text.length
    const end = el.selectionEnd ?? text.length
    setText(text.slice(0, start) + e + text.slice(end))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + e.length, start + e.length)
    })
  }

  return (
    <form
      className="border-t border-al-2 bg-surface p-3"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      {image && (
        <div className="relative mb-2 inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="পাঠানোর জন্য বেছে নেওয়া ছবি" className="max-h-28 rounded-btn" />
          <Button type="button" size="icon-xs" variant="dark" className="absolute -top-2 -right-2 rounded-full" aria-label="ছবি বাদ দাও" onClick={() => setImage(null)}>
            <X aria-hidden="true" />
          </Button>
        </div>
      )}
      <div className="flex items-end gap-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label="ইমোজি">
              <Smile aria-hidden="true" className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="grid w-64 grid-cols-6 gap-1 p-2">
            {EMOJIS.map((e) => (
              <DropdownMenuItem key={e} onSelect={() => addEmoji(e)} className="justify-center text-xl" aria-label={`ইমোজি ${e}`}>
                {e}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label="ছবি যোগ করো" onClick={() => fileRef.current?.click()}>
          <ImagePlus aria-hidden="true" className="size-5" />
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            pickImage(e.target.files?.[0])
            e.target.value = ""
          }}
        />
        <label htmlFor="chat-input" className="sr-only">
          বার্তা লেখো
        </label>
        <Textarea
          id="chat-input"
          ref={areaRef}
          rows={1}
          value={text}
          disabled={disabled}
          maxLength={MAX_TEXT}
          placeholder={disabled ? "চ্যাট এখন বন্ধ" : "বার্তা লেখো…"}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            }
          }}
          className="max-h-32 min-h-[46px] flex-1 resize-none"
        />
        <Button type="submit" variant="dark" size="icon" disabled={!canSend} aria-label="পাঠাও">
          <Send aria-hidden="true" />
        </Button>
      </div>
      {!disabled && <p className="mt-1 hidden text-[11px] text-ink-2 sm:block">Enter চাপলে পাঠাবে, Shift+Enter নতুন লাইন</p>}
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Messages pane                                                        */
/* ------------------------------------------------------------------ */
function RoomPane({ room, onBack }: { room: ChatRoom; onBack: () => void }) {
  const { user } = useAuth()
  const { messages, isPending, isError, refetch, send, report } = useChatRoom(room.id)
  const listRef = React.useRef<HTMLOListElement>(null)

  // Keep the newest message in view.
  React.useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length, room.id])

  return (
    <section aria-labelledby="room-title" className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-2 border-b border-al-2 bg-surface px-3 py-2.5">
        <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="রুমের তালিকা" onClick={onBack}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <h2 id="room-title" className="min-w-0 flex-1 truncate font-heading font-bold">
          {room.name}
        </h2>
        {room.locked && (
          <span className="inline-flex items-center gap-1 rounded-full bg-danger-tint px-2 py-0.5 text-xs font-semibold text-danger">
            <Lock aria-hidden="true" className="size-3.5" /> বন্ধ
          </span>
        )}
      </header>
      {room.locked && (
        <p role="status" className="flex items-center gap-2 bg-danger-tint px-4 py-2 text-sm font-semibold text-danger">
          <Lock aria-hidden="true" className="size-4 shrink-0" />
          লাইভ পরীক্ষা চলছে — চ্যাট বন্ধ
        </p>
      )}
      {room.mutedUntil && (
        <p role="status" className="flex items-center gap-2 bg-warn-tint px-4 py-2 text-sm font-semibold text-warn">
          <BellOff aria-hidden="true" className="size-4 shrink-0" />
          মডারেটর তোমাকে {formatBnDateTime(room.mutedUntil)} পর্যন্ত মিউট করেছে। এই সময় বার্তা পাঠানো যাবে না।
        </p>
      )}
      <div className="min-h-0 flex-1 bg-al-0">
        {isPending ? (
          <div className="p-4">
            <ListSkeleton rows={4} />
          </div>
        ) : isError ? (
          <ErrorState compact onRetry={() => refetch()} />
        ) : messages.length === 0 ? (
          <EmptyState compact title="এখনো কোনো বার্তা নেই" description="প্রথম বার্তাটা তুমিই পাঠাও।" />
        ) : (
          <ol ref={listRef} aria-live="polite" aria-relevant="additions" className="h-full space-y-3 overflow-y-auto p-4">
            {messages.map((m) => (
              <Bubble key={m.id} m={m} mine={m.senderId === user?.id} onReport={() => report.mutate(m.id)} />
            ))}
          </ol>
        )}
      </div>
      <Composer disabled={room.locked || !!room.mutedUntil} onSend={(input) => send.mutate(input)} />
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Page 22: batch chat (students and teachers)                          */
/* ------------------------------------------------------------------ */
export function ChatView({ className }: { className?: string }) {
  const rooms = useQuery({ queryKey: qk.chat.rooms, queryFn: api.chat.rooms, refetchInterval: 15_000 })
  const [picked, setPicked] = React.useState<string | null>(null)
  const list = rooms.data ?? []
  // Desktop always shows a room (the first by default); mobile shows the list until one is picked.
  const active = list.find((r) => r.id === picked) ?? list[0]

  if (rooms.isPending) {
    return (
      <div className={cn("card-brand p-4", className)}>
        <ListSkeleton rows={3} />
      </div>
    )
  }
  if (rooms.isError) {
    return (
      <div className={cn("card-brand", className)}>
        <ErrorState onRetry={() => rooms.refetch()} />
      </div>
    )
  }
  if (list.length === 0) {
    return (
      <div className={cn("card-brand", className)}>
        <EmptyState title="কোনো ব্যাচ চ্যাট নেই" description="কোনো ব্যাচে যুক্ত হলে সেই ব্যাচের চ্যাট এখানে দেখাবে।" />
      </div>
    )
  }

  return (
    <div className={cn("card-brand flex overflow-hidden", className)}>
      <nav aria-label="ব্যাচ চ্যাট রুম" className={cn("w-full shrink-0 border-al-2 lg:flex lg:w-72 lg:flex-col lg:border-r", picked ? "hidden" : "flex flex-col")}>
        <p className="border-b border-al-2 px-4 py-3 font-heading font-bold">ব্যাচ চ্যাট</p>
        <ul className="flex-1 overflow-y-auto">
          {list.map((r) => {
            const isActive = r.id === active?.id
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => setPicked(r.id)}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "relative flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-al-0",
                    isActive && "lg:bg-orange-tint"
                  )}
                >
                  {isActive && <span aria-hidden="true" className="absolute inset-y-2 left-0 hidden w-1 rounded-r bg-orange lg:block" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 font-heading font-semibold">
                      <span className="truncate">{r.name}</span>
                      {r.locked && <Lock aria-label="বন্ধ" className="size-3.5 shrink-0 text-danger" />}
                    </span>
                    <span className="block text-xs text-ink-2">{r.lastMessageAt ? formatBnRelative(r.lastMessageAt) : "কোনো বার্তা নেই"}</span>
                  </span>
                  {r.unread > 0 && (
                    <span className="num flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-text px-1.5 text-[11px] font-bold text-white">
                      <span className="sr-only">নতুন বার্তা </span>
                      {toBnDigits(r.unread)}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
      {active && (
        <div className={cn("min-w-0 flex-1 flex-col lg:flex", picked ? "flex" : "hidden")}>
          <RoomPane key={active.id} room={active} onBack={() => setPicked(null)} />
        </div>
      )}
    </div>
  )
}
