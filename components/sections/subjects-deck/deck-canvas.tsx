"use client"

import * as React from "react"
import { createDeckScene, type DeckCard, type DeckScene } from "./deck-scene"

type DeckCanvasProps = {
  cards: DeckCard[]
  /** Front card index, driven by the chips. */
  front: number
  onFrontChange: (index: number, byUser: boolean) => void
  /** WebGL failed after all: the parent falls back to the card grid. */
  onFail: () => void
}

/**
 * Mounts the three.js subject deck. Loaded with next/dynamic (ssr: false) only when the section
 * is near the viewport, so three never ships in the main bundle. The canvas is decorative
 * (aria-hidden): the chips and the CTA next to it offer the same choices.
 */
export default function DeckCanvas({ cards, front, onFrontChange, onFail }: DeckCanvasProps) {
  const stageRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const sceneRef = React.useRef<DeckScene | null>(null)
  const cardsRef = React.useRef(cards)
  const onFrontRef = React.useRef(onFrontChange)
  const onFailRef = React.useRef(onFail)

  React.useEffect(() => {
    onFrontRef.current = onFrontChange
    onFailRef.current = onFail
  }, [onFrontChange, onFail])

  // Create once, after the Bangla and Latin fonts are ready so the card textures use them.
  React.useEffect(() => {
    let cancelled = false
    const root = getComputedStyle(document.documentElement)
    const fonts = [
      `800 48px ${root.getPropertyValue("--font-anek-bangla")}`,
      `700 30px ${root.getPropertyValue("--font-noto-bengali")}`,
      `700 30px ${root.getPropertyValue("--font-poppins")}`,
    ]
    Promise.all(fonts.map((f) => document.fonts.load(f, "Aa1 অআ১")))
      .catch(() => undefined)
      .then(() => {
        if (cancelled || !canvasRef.current || !stageRef.current) return
        try {
          sceneRef.current = createDeckScene(canvasRef.current, stageRef.current, {
            onFrontChange: (i, byUser) => onFrontRef.current(i, byUser),
          })
        } catch (err) {
          console.warn("3D deck disabled:", err)
          onFailRef.current()
          return
        }
        void sceneRef.current.setDeck(cardsRef.current)
      })
    return () => {
      cancelled = true
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [])

  // New deck (SSC ↔ HSC): textures are swapped and the front resets inside the scene.
  React.useEffect(() => {
    cardsRef.current = cards
    void sceneRef.current?.setDeck(cards)
  }, [cards])

  React.useEffect(() => {
    sceneRef.current?.bringToFront(front)
  }, [front])

  return (
    <div ref={stageRef} className="absolute inset-0">
      <canvas ref={canvasRef} aria-hidden="true" className="block size-full" />
    </div>
  )
}
