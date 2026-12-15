"use client"

import * as React from "react"
import { splitCountdown } from "@/lib/bn"
import { createHeroScene, type HeroScene } from "./scene"

type HeroCanvasProps = {
  target: string
  label: string
  /** Called if WebGL fails after all, so the parent can fall back to 2D digits. */
  onFail: () => void
}

function values(target: string): number[] {
  const { days, hours, minutes, seconds } = splitCountdown(new Date(target).getTime() - Date.now())
  return [days, hours, minutes, seconds]
}

/** Mounts the three.js flip counter. Loaded with next/dynamic (ssr: false), so three never ships in the SSR bundle. */
export default function HeroCanvas({ target, label, onFail }: HeroCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const sceneRef = React.useRef<HeroScene | null>(null)
  const targetRef = React.useRef(target)
  const onFailRef = React.useRef(onFail)

  React.useEffect(() => {
    onFailRef.current = onFail
  }, [onFail])

  // Create once (after fonts are ready, so canvas text uses Poppins / Anek Bangla).
  React.useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setInterval> | undefined
    const root = getComputedStyle(document.documentElement)
    const fonts = [
      `700 120px ${root.getPropertyValue("--font-poppins")}`,
      `600 40px ${root.getPropertyValue("--font-anek-bangla")}`,
    ]
    Promise.all(fonts.map((f) => document.fonts.load(f, "Aa1 অআ১")))
      .catch(() => undefined)
      .then(() => {
        if (cancelled || !canvasRef.current || !stageRef.current) return
        try {
          sceneRef.current = createHeroScene(canvasRef.current, stageRef.current)
        } catch (err) {
          console.warn("3D disabled:", err)
          onFailRef.current()
          return
        }
        sceneRef.current.setValues(values(targetRef.current), true)
        timer = setInterval(() => sceneRef.current?.setValues(values(targetRef.current)), 1000)
      })
    return () => {
      cancelled = true
      clearInterval(timer)
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [])

  // Switching exam flips the blocks to the new numbers, as in the original hero.
  React.useEffect(() => {
    targetRef.current = target
    sceneRef.current?.setValues(values(target))
  }, [target])

  return (
    <div ref={stageRef} className="absolute inset-0">
      <canvas
        ref={canvasRef}
        className="block size-full cursor-grab"
        role="img"
        aria-label={`${label} শুরু হতে বাকি সময় দেখানো 3D ফ্লিপ কাউন্টার; টেনে ঘোরানো যায়`}
      />
    </div>
  )
}
