"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { authStore } from "@/lib/auth-store"
import type { AuthSession, LoginInput, RegisterInput, Role, User } from "@/types/user"

type AuthContextValue = {
  /** "loading" during SSR and hydration, before localStorage is read. */
  status: "loading" | "authenticated" | "anonymous"
  user: User | null
  role: Role | null
  login: (input: LoginInput) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  /** Mock mode only: preview any role with its demo account. */
  demoLogin: (role: Role) => Promise<User>
  logout: () => void
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

const getServerSnapshot = (): AuthSession | null | undefined => undefined

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const session = React.useSyncExternalStore(authStore.subscribe, authStore.get, getServerSnapshot)
  const queryClient = useQueryClient()

  const value = React.useMemo<AuthContextValue>(() => {
    const start = (s: AuthSession) => {
      queryClient.clear()
      authStore.set(s)
      return s.user
    }
    return {
      status: session === undefined ? "loading" : session ? "authenticated" : "anonymous",
      user: session?.user ?? null,
      role: session?.user.role ?? null,
      login: async (input) => start(await api.auth.login(input)),
      register: async (input) => start(await api.auth.register(input)),
      demoLogin: async (role) => start(await api.auth.demoLogin(role)),
      logout: () => {
        authStore.set(null)
        queryClient.clear()
      },
    }
  }, [session, queryClient])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}
