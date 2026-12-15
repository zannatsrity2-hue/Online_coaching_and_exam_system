import type { AuthSession } from "@/types/user"

/*
 * Tiny external store for the signed-in session, persisted to localStorage.
 * React reads it through useSyncExternalStore (see AuthProvider); lib/api.ts reads the token.
 */

const KEY = "countdown.session.v1"
const listeners = new Set<() => void>()
let cache: AuthSession | null | undefined // undefined = not read yet

function read(): AuthSession | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as AuthSession) : null
  } catch {
    return null
  }
}

export const authStore = {
  get(): AuthSession | null {
    if (cache === undefined) cache = read()
    return cache
  },
  set(session: AuthSession | null) {
    cache = session
    try {
      if (session) window.localStorage.setItem(KEY, JSON.stringify(session))
      else window.localStorage.removeItem(KEY)
    } catch {
      /* storage full or blocked: keep the in-memory session */
    }
    listeners.forEach((l) => l())
  },
  token(): string | null {
    return authStore.get()?.token ?? null
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        cache = read()
        listener()
      }
    }
    window.addEventListener("storage", onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener("storage", onStorage)
    }
  },
}
