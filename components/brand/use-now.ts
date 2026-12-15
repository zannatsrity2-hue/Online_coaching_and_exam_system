"use client"

import { useSyncExternalStore } from "react"

/*
 * One shared 1-second clock for every countdown on the page.
 * The server snapshot is null, so countdowns render a neutral state during SSR and
 * hydration, then switch to the real time on the client without a mismatch.
 */
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!timer) timer = setInterval(() => listeners.forEach((l) => l()), 1000)
  return () => {
    listeners.delete(listener)
    if (!listeners.size && timer) {
      clearInterval(timer)
      timer = null
    }
  }
}

const getSnapshot = () => Math.floor(Date.now() / 1000) * 1000
const getServerSnapshot = () => null

/** Current time in ms, ticking each second; null before hydration. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
