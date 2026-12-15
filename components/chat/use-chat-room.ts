"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { useAuth } from "@/components/providers"
import { api, ApiError } from "@/lib/api"
import { qk } from "@/lib/query-keys"
import type { Message } from "@/types/chat"

const POLL_MS = 4000

/**
 * Everything one chat room needs: messages, send, report.
 * Real-time is mocked with polling. TODO(real API): replace the polling below with a WebSocket
 * (e.g. Django Channels) inside this hook only; components keep the same interface.
 */
export function useChatRoom(roomId: string | null) {
  const qc = useQueryClient()
  const { user } = useAuth()
  const key = qk.chat.messages(roomId ?? "")

  const messages = useQuery({
    queryKey: key,
    queryFn: () => api.chat.messages(roomId as string),
    enabled: !!roomId,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  })

  const send = useMutation({
    mutationFn: (input: { text: string; imageUrl?: string }) => api.chat.send(roomId as string, input),
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: key })
      const prev = qc.getQueryData<Message[]>(key)
      if (user && roomId) {
        const temp: Message = {
          id: `tmp-${Date.now()}`,
          roomId,
          senderId: user.id,
          senderName: user.name,
          senderRole: user.role,
          text: input.text,
          imageUrl: input.imageUrl,
          createdAt: new Date().toISOString(),
        }
        qc.setQueryData<Message[]>(key, (list) => [...(list ?? []), temp])
      }
      return { prev }
    },
    onError: (err, _input, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev)
      toast.error(err instanceof ApiError ? err.message : "বার্তা পাঠানো যায়নি")
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key })
      void qc.invalidateQueries({ queryKey: qk.chat.rooms })
    },
  })

  const report = useMutation({
    mutationFn: (messageId: string) => api.chat.report(messageId),
    onSuccess: (_r, messageId) => {
      qc.setQueryData<Message[]>(key, (list) => list?.map((m) => (m.id === messageId ? { ...m, reported: true } : m)))
      toast.success("রিপোর্ট করা হয়েছে। মডারেটর দেখবেন।")
    },
    onError: () => toast.error("রিপোর্ট করা যায়নি"),
  })

  return {
    messages: messages.data ?? [],
    isPending: !!roomId && messages.isPending,
    isError: messages.isError,
    refetch: messages.refetch,
    send,
    report,
  }
}
