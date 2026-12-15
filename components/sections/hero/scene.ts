/**
 * The 3D flip counter from design/hero-countdown.html, ported to the `three` npm package.
 * Same geometry, lights, gears, flip timing and drag-to-rotate. Colours come from the CSS tokens.
 * No React here: hero-canvas.tsx mounts it and calls setValues() every second.
 */
import * as THREE from "three"

export type HeroScene = {
  /** [days, hours, minutes, seconds]; `instant` skips the flip (first paint, exam switch). */
  setValues: (values: number[], instant?: boolean) => void
  dispose: () => void
}

const UNITS = ["দিন", "ঘণ্টা", "মিনিট", "সেকেন্ড"]

/** Read a colour token (e.g. "--color-ink") from :root so the scene follows the design system. */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}
function fontVar(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function textTexture(text: string, font: string, color: string, w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const x = c.getContext("2d") as CanvasRenderingContext2D
  x.font = font
  x.textAlign = "center"
  x.textBaseline = "middle"
  x.fillStyle = color
  const size = Number(/(\d+)px/.exec(font)?.[1] ?? 64)
  x.fillText(text, w / 2, h / 2 + size * 0.05)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function gear(r: number, teeth: number, mat: THREE.Material) {
  const sh = new THREE.Shape()
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2
    const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2
    const rr = i % 2 ? r : r * 1.14
    if (i === 0) sh.moveTo(Math.cos(a0) * rr, Math.sin(a0) * rr)
    sh.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr)
    sh.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr)
  }
  const hole = new THREE.Path()
  hole.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true)
  sh.holes.push(hole)
  return new THREE.Mesh(
    new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }),
    mat
  )
}

export function createHeroScene(canvas: HTMLCanvasElement, stage: HTMLElement): HeroScene {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  const SPEED = reduce ? 0.25 : 1

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 300)
  camera.position.set(0, 0.3, 17)
  camera.lookAt(0, 0, 0)

  const C = {
    white: token("--color-white") || "#fff",
    steel: token("--color-steel"),
    ink: token("--color-ink"),
    ink2: token("--color-ink-2"),
    orange: token("--color-orange"),
    peach: token("--color-peach"),
  }
  const poppins = fontVar("--font-poppins", "sans-serif")
  const anek = fontVar("--font-anek-bangla", "sans-serif")

  scene.add(new THREE.HemisphereLight(C.white, C.steel, 1.6))
  const key = new THREE.DirectionalLight(C.white, 2.2)
  key.position.set(-4, 6, 8)
  scene.add(key)
  const rim = new THREE.DirectionalLight(C.peach, 1.2)
  rim.position.set(6, -2, -4)
  scene.add(rim)

  const root = new THREE.Group()
  scene.add(root)
  const body = new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.45, metalness: 0.3 })
  const steel = new THREE.MeshStandardMaterial({ color: C.steel, roughness: 0.3, metalness: 0.85 })
  const orange = new THREE.MeshStandardMaterial({ color: C.orange, roughness: 0.4, metalness: 0.2 })

  const digitTex = (s: string) => textTexture(s, `700 150px ${poppins}`, C.white, 420, 300)

  type Block = { g: THREE.Group; b: THREE.Mesh; front: THREE.MeshStandardMaterial; w: number; shown: string | null; next: string | null; phase: number }
  const blocks: Block[] = UNITS.map((u, i) => {
    const w = i === 0 ? 3.4 : 2.5
    const front = new THREE.MeshStandardMaterial({ map: digitTex("00"), roughness: 0.5 })
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, 1.2), [body, body, body, body, front, body])
    const g = new THREE.Group()
    g.add(b)
    // steel axle pins
    ;[-1, 1].forEach((sx) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 20), steel)
      pin.rotation.z = Math.PI / 2
      pin.position.x = sx * (w / 2 + 0.12)
      g.add(pin)
    })
    const lab = textTexture(u, `600 56px ${anek}`, C.ink2, 300, 90)
    const lm = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.57), new THREE.MeshBasicMaterial({ map: lab, transparent: true }))
    lm.position.y = -1.75
    g.add(lm)
    root.add(g)
    return { g, b, front, w, shown: null, next: null, phase: 1 }
  })

  // lay out in a row
  const gap = 0.45
  const total = blocks.reduce((a, b) => a + b.w, 0) + gap * (blocks.length - 1)
  let x = -total / 2
  blocks.forEach((bl) => {
    bl.g.position.x = x + bl.w / 2
    x += bl.w + gap
  })
  // colon dots
  for (let i = 1; i < blocks.length; i++) {
    const cx = (blocks[i - 1].g.position.x + blocks[i - 1].w / 2 + blocks[i].g.position.x - blocks[i].w / 2) / 2
    ;[0.4, -0.4].forEach((y) => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), orange)
      d.position.set(cx, y, 0.3)
      root.add(d)
    })
  }
  // gears behind
  const g1 = gear(2.6, 20, steel)
  g1.position.set(-7.4, 2.4, -5.5)
  const g2 = gear(1.5, 12, orange)
  g2.position.set(-4.0, 3.7, -5.8)
  const g3 = gear(2.0, 16, steel)
  g3.position.set(8.6, -2.2, -5.5)
  root.add(g1, g2, g3)

  function paint(bl: Block, str: string) {
    const old = bl.front.map
    bl.front.map = digitTex(str)
    bl.front.needsUpdate = true
    old?.dispose()
  }

  function setValues(vals: number[], instant = false) {
    vals.forEach((v, i) => {
      const str = String(Math.max(0, v)).padStart(i === 0 ? 3 : 2, "0")
      const bl = blocks[i]
      if (!bl || bl.shown === str) return
      if (instant || bl.shown === null || reduce) {
        paint(bl, str)
        bl.shown = str
        bl.next = null
        bl.phase = 1
        bl.b.rotation.x = 0
        return
      }
      bl.next = str
      bl.phase = 0
    })
  }

  /* ---- pointer: parallax + drag to rotate with inertia ---- */
  const p = { x: 0, y: 0, sx: 0, sy: 0, dragging: false, rot: 0, vel: 0, lastX: 0 }
  const onMove = (e: PointerEvent) => {
    p.x = (e.clientX / innerWidth) * 2 - 1
    p.y = (e.clientY / innerHeight) * 2 - 1
    if (p.dragging) {
      p.vel = (e.clientX - p.lastX) * 0.006
      p.rot += p.vel
      p.lastX = e.clientX
    }
  }
  const onDown = (e: PointerEvent) => {
    p.dragging = true
    p.lastX = e.clientX
    canvas.style.cursor = "grabbing"
  }
  const onUp = () => {
    p.dragging = false
    canvas.style.cursor = ""
  }
  addEventListener("pointermove", onMove, { passive: true })
  canvas.addEventListener("pointerdown", onDown)
  addEventListener("pointerup", onUp)
  canvas.style.touchAction = "pan-y"

  /* ---- resize ---- */
  function resize() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const k = Math.min(1, w / 1100)
    root.scale.setScalar(0.55 + 0.45 * k)
  }
  const ro = new ResizeObserver(resize)
  ro.observe(stage)
  resize()

  /* ---- loop, paused while off-screen ---- */
  let last = performance.now()
  function loop(now: number) {
    const dt = (Math.min((now - last) / 1000, 0.05) || 0) * SPEED
    last = now
    p.sx += (p.x - p.sx) * 0.05
    p.sy += (p.y - p.sy) * 0.05
    if (!p.dragging) {
      p.vel *= 0.94
      p.rot += p.vel
    }
    root.rotation.y = p.rot * 0.5 + p.sx * 0.18
    root.rotation.x = -0.08 + p.sy * 0.08
    blocks.forEach((bl) => {
      if (bl.phase < 1) {
        bl.phase = Math.min(1, bl.phase + dt * 3.2)
        if (bl.phase >= 0.5 && bl.next) {
          paint(bl, bl.next)
          bl.shown = bl.next
          bl.next = null
        }
        bl.b.rotation.x = bl.phase < 0.5 ? bl.phase * Math.PI : -(1 - bl.phase) * Math.PI
      }
    })
    g1.rotation.z += dt * 0.3
    g2.rotation.z -= ((dt * 0.3 * 20) / 12)
    g3.rotation.z -= dt * 0.25
    renderer.render(scene, camera)
  }
  const io = new IntersectionObserver(([en]) => {
    if (en?.isIntersecting) {
      last = performance.now()
      renderer.setAnimationLoop(loop)
    } else renderer.setAnimationLoop(null)
  })
  io.observe(stage)

  return {
    setValues,
    dispose() {
      renderer.setAnimationLoop(null)
      io.disconnect()
      ro.disconnect()
      removeEventListener("pointermove", onMove)
      removeEventListener("pointerup", onUp)
      canvas.removeEventListener("pointerdown", onDown)
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose()
          const mats = Array.isArray(o.material) ? o.material : [o.material]
          mats.forEach((m: THREE.Material & { map?: THREE.Texture | null }) => {
            m.map?.dispose()
            m.dispose()
          })
        }
      })
      renderer.dispose()
    },
  }
}

/** True when the browser can create a WebGL context. */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas")
    return !!(c.getContext("webgl2") || c.getContext("webgl"))
  } catch {
    return false
  }
}
