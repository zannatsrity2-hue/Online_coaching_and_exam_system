import * as THREE from "three"
import {
  drawBack,
  drawCoverFront,
  drawModelFront,
  drawPlaceholderFront,
  type DeckFonts,
  type DeckPalette,
  type FaceInfo,
} from "./card-texture"
import { createModelKit, type SubjectModel } from "./subject-models"

/**
 * The subject deck: a fan of 5–6 cards (ported from design/d10-flashcards.html). The front card is
 * bigger and centred; it flips to show its back; auto-play flips it, then moves to the next card.
 * Click the front card to flip it, a side card to bring it forward. Gentle mouse tilt, a few brand
 * shapes floating around, rendering paused while the stage is off-screen.
 * Colours and fonts come from the CSS tokens.
 */

export type DeckCard = FaceInfo & {
  id: string
  /** SSC: board book cover URL. */
  cover?: string
  /** HSC: show the subject's 3D model on the front. */
  model?: boolean
}

export type DeckScene = {
  /** Swap the deck (disposes the old textures); the front resets to the first card. */
  setDeck: (cards: DeckCard[]) => Promise<void>
  /** Bring a card to the front (from the chips); pauses auto-play. Does not call onFrontChange. */
  bringToFront: (index: number) => void
  dispose: () => void
}

type Options = {
  /** The front card changed inside the scene: by auto-play (`byUser` false) or a click on the canvas. */
  onFrontChange: (index: number, byUser: boolean) => void
}

const MAX_CARDS = 6
const CW = 3.0
const CH = 4.12
const FLIP_AT = 2.2 // s: auto-play flips the front card
const NEXT_AT = 4.6 // s: …then moves to the next card
const PAUSE = 6 // s: auto-play waits this long after any user interaction

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
const fontVar = (name: string) => token(name) || "sans-serif"

async function loadImage(url: string) {
  const img = new Image()
  img.decoding = "async"
  img.src = url
  await img.decode()
  return img
}

type CardState = {
  group: THREE.Group
  front: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  back: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  holder: THREE.Group
  model: SubjectModel | null
  flip: number
  flipT: number
}

export function createDeckScene(canvas: HTMLCanvasElement, stage: HTMLElement, opts: Options): DeckScene {
  const P: DeckPalette = {
    ink: token("--color-ink"),
    ink2: token("--color-ink-2"),
    surface: token("--color-surface"),
    steel: token("--color-steel"),
    al2: token("--color-al-2"),
    orange: token("--color-orange"),
    orangeText: token("--color-orange-text"),
    peach: token("--color-peach"),
  }
  const F: DeckFonts = {
    heading: fontVar("--font-anek-bangla"),
    body: fontVar("--font-noto-bengali"),
    latin: fontVar("--font-poppins"),
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, stage.clientWidth < 640 ? 1.5 : 2))
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
  camera.position.set(0, 0.4, 14)
  camera.lookAt(0, 0, 0)
  scene.add(new THREE.HemisphereLight(P.surface, P.steel, 2.4))
  const key = new THREE.DirectionalLight(P.surface, 1.4)
  key.position.set(3, 6, 8)
  scene.add(key)

  const root = new THREE.Group()
  scene.add(root)

  // Cards: front and back planes (each one-sided), a soft shadow, and a holder for the HSC model.
  const cardGeo = new THREE.PlaneGeometry(CW, CH)
  const shadowGeo = new THREE.PlaneGeometry(CW * 0.95, CH * 0.95)
  const shadowMat = new THREE.MeshBasicMaterial({ color: P.ink, transparent: true, opacity: 0.12, depthWrite: false })
  const cards: CardState[] = Array.from({ length: MAX_CARDS }, () => {
    const group = new THREE.Group()
    const front = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.5 }))
    const back = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.5 }))
    back.rotation.y = Math.PI
    const shadow = new THREE.Mesh(shadowGeo, shadowMat)
    shadow.position.set(0.18, -0.22, -0.06)
    const holder = new THREE.Group()
    holder.position.set(0, 0.3, 0.55)
    group.add(shadow, front, back, holder)
    group.visible = false
    root.add(group)
    return { group, front, back, holder, model: null, flip: 0, flipT: 0 }
  })
  const kit = createModelKit({ ink: P.ink, steel: P.steel, surface: P.surface, orange: P.orange })

  // Brand shapes floating around the fan: one orange torus, steel gears and an icosahedron.
  const bitGeos: THREE.BufferGeometry[] = []
  const bitMats = {
    orange: new THREE.MeshStandardMaterial({ color: P.orange, roughness: 0.6, metalness: 0.1, flatShading: true }),
    steel: new THREE.MeshStandardMaterial({ color: P.steel, roughness: 0.4, metalness: 0.4, flatShading: true }),
  }
  const geo = <T extends THREE.BufferGeometry>(g: T) => (bitGeos.push(g), g)
  const gearHub = geo(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 20))
  const gearTooth = geo(new THREE.BoxGeometry(0.14, 0.16, 0.14))
  const makeGear = () => {
    const g = new THREE.Group()
    g.add(new THREE.Mesh(gearHub, bitMats.steel))
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      const t = new THREE.Mesh(gearTooth, bitMats.steel)
      t.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42)
      t.rotation.y = -a
      g.add(t)
    }
    g.rotation.x = Math.PI / 2
    const wrapper = new THREE.Group()
    wrapper.add(g)
    return wrapper
  }
  const bits: { obj: THREE.Object3D; y: number; spin: THREE.Vector3 }[] = [
    { obj: new THREE.Mesh(geo(new THREE.TorusGeometry(0.34, 0.13, 12, 24)), bitMats.orange), y: 2.7, spin: new THREE.Vector3(0.6, 0.8, 0) },
    { obj: makeGear(), y: 2.8, spin: new THREE.Vector3(0, 0, 0.5) },
    { obj: makeGear(), y: -2.8, spin: new THREE.Vector3(0, 0, -0.4) },
    { obj: new THREE.Mesh(geo(new THREE.IcosahedronGeometry(0.4, 0)), bitMats.steel), y: -2.6, spin: new THREE.Vector3(0.5, 0.7, 0) },
  ]
  const bitX = [-4.6, 4.7, 4.3, -4.4]
  bits.forEach((b, k) => {
    b.obj.position.set(bitX[k], b.y, -2.2 - (k % 2) * 0.4)
    b.obj.scale.setScalar(k === 1 || k === 2 ? 0.9 : 1)
    scene.add(b.obj)
  })

  // State
  let n = 0
  let front = 0
  let timer = 0
  let phase = 0 // 0: waiting to flip, 1: flipped, waiting to move on
  let loadId = 0
  let disposed = false
  let t = 0

  const pointer = { x: 0, y: 0, sx: 0, sy: 0, ndc: new THREE.Vector2(9, 9), downX: 0, downY: 0 }
  const raycaster = new THREE.Raycaster()
  const hitCard = (): number => {
    raycaster.setFromCamera(pointer.ndc, camera)
    const hit = raycaster.intersectObjects(cards.filter((c) => c.group.visible).map((c) => c.group), true)[0]
    if (!hit) return -1
    return cards.findIndex((c) => {
      let o: THREE.Object3D | null = hit.object
      while (o && o !== c.group) o = o.parent
      return o === c.group
    })
  }

  const userPause = () => {
    timer = -PAUSE
    phase = 0
  }
  const setFront = (i: number, byUser: boolean) => {
    if (i === front) return
    cards[front].flipT = 0
    front = i
    opts.onFrontChange(i, byUser)
  }

  function onPointerMove(e: PointerEvent) {
    pointer.x = (e.clientX / innerWidth) * 2 - 1
    pointer.y = (e.clientY / innerHeight) * 2 - 1
    const r = canvas.getBoundingClientRect()
    pointer.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1)
    if (e.target === canvas) canvas.style.cursor = hitCard() >= 0 ? "pointer" : ""
  }
  function onPointerDown(e: PointerEvent) {
    pointer.downX = e.clientX
    pointer.downY = e.clientY
  }
  function onPointerUp(e: PointerEvent) {
    if (Math.hypot(e.clientX - pointer.downX, e.clientY - pointer.downY) > 6) return
    const r = canvas.getBoundingClientRect()
    pointer.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1)
    const i = hitCard()
    if (i < 0) return
    userPause()
    if (i === front) cards[i].flipT = cards[i].flipT ? 0 : Math.PI
    else setFront(i, true)
  }
  function onPointerLeave() {
    pointer.ndc.set(9, 9)
    canvas.style.cursor = ""
  }
  addEventListener("pointermove", onPointerMove, { passive: true })
  canvas.addEventListener("pointerdown", onPointerDown)
  canvas.addEventListener("pointerup", onPointerUp)
  canvas.addEventListener("pointerleave", onPointerLeave)
  canvas.style.touchAction = "pan-y"

  function resize() {
    const w = stage.clientWidth
    const h = stage.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    root.scale.setScalar(w < 520 ? 0.7 : 1)
  }
  const ro = new ResizeObserver(resize)
  ro.observe(stage)
  resize()

  const target = new THREE.Vector3()
  const scaleV = new THREE.Vector3()
  const clock = new THREE.Clock()
  function loop() {
    const dt = Math.min(clock.getDelta(), 0.05)
    t += dt
    const ease = 1 - Math.pow(1 - 0.09, dt * 60) // the reference's 0.09-per-frame lerp, frame-rate independent
    const flipEase = 1 - Math.pow(1 - 0.1, dt * 60)
    pointer.sx += (pointer.x - pointer.sx) * 0.05
    pointer.sy += (pointer.y - pointer.sy) * 0.05

    if (n > 1) {
      timer += dt
      if (phase === 0 && timer > FLIP_AT) {
        cards[front].flipT = Math.PI
        phase = 1
      } else if (phase === 1 && timer > NEXT_AT) {
        setFront((front + 1) % n, false)
        phase = 0
        timer = 0
      }
    }

    const half = Math.floor(n / 2)
    for (let i = 0; i < n; i++) {
      const c = cards[i]
      const k = ((((i - front) % n) + n + half) % n) - half
      const a = Math.abs(k)
      let tx = k * 2.25
      let tz = -a * 0.9 + (k === 0 ? 0.6 : 0)
      if (a >= 3) {
        tx = Math.sign(k) * 5.4
        tz = -3.2
      }
      const ty = -a * 0.32 + (k === 0 ? 0.25 : 0) + Math.sin(t * 1.3 + i) * 0.06
      c.group.position.lerp(target.set(tx, ty, tz), ease)
      const sc = k === 0 ? 1.12 : Math.max(0.6, 0.92 - a * 0.04 - (a >= 3 ? 0.15 : 0))
      c.group.scale.lerp(scaleV.set(sc, sc, sc), ease)
      c.flip += (c.flipT - c.flip) * flipEase
      c.group.rotation.set(pointer.sy * 0.08, -k * 0.16 + pointer.sx * 0.15 + c.flip, -k * 0.08)
      if (c.model) {
        // The model shows only while the front faces the camera: it shrinks away as the card flips.
        const vis = Math.max(0, Math.min(1, Math.cos(c.flip) * 1.6))
        c.holder.visible = vis > 0.01
        c.holder.scale.setScalar(vis)
        c.holder.rotation.y += 0.6 * dt
        c.holder.position.y = 0.3 + Math.sin(t * 1.5 + i) * 0.05
        c.model.update?.(dt, t)
      }
    }
    bits.forEach((b, k) => {
      b.obj.rotation.x += b.spin.x * dt
      b.obj.rotation.y += b.spin.y * dt
      b.obj.rotation.z += b.spin.z * dt
      b.obj.position.y = b.y + Math.sin(t + k) * 0.2
    })
    renderer.render(scene, camera)
  }
  const io = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) {
      clock.getDelta()
      renderer.setAnimationLoop(loop)
    } else renderer.setAnimationLoop(null)
  })
  io.observe(stage)

  const texture = (c: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = anisotropy
    return tex
  }

  return {
    async setDeck(list) {
      const id = ++loadId
      const faces = await Promise.all(
        list.slice(0, MAX_CARDS).map(async (card) => {
          let frontFace: HTMLCanvasElement
          if (card.cover) {
            try {
              frontFace = drawCoverFront(await loadImage(card.cover), P)
            } catch {
              frontFace = drawPlaceholderFront(card, P, F)
            }
          } else if (card.model) frontFace = drawModelFront(card, P, F)
          else frontFace = drawPlaceholderFront(card, P, F)
          return { card, frontFace, backFace: drawBack(card, P, F) }
        })
      )
      if (disposed || id !== loadId) return
      n = faces.length
      cards.forEach((c, i) => {
        c.front.material.map?.dispose()
        c.back.material.map?.dispose()
        c.front.material.map = null
        c.back.material.map = null
        if (c.model) c.holder.remove(c.model.group)
        c.model = null
        c.flip = c.flipT = 0
        c.group.visible = i < n
        if (i >= n) return
        c.front.material.map = texture(faces[i].frontFace)
        c.back.material.map = texture(faces[i].backFace)
        c.front.material.needsUpdate = true
        c.back.material.needsUpdate = true
        c.model = faces[i].card.model ? kit.build(faces[i].card.id) : null
        if (c.model) c.holder.add(c.model.group)
      })
      front = 0
      timer = 0
      phase = 0
    },
    bringToFront(i) {
      // Already in front (e.g. React echoing the scene's own change back): nothing to do, keep auto-play.
      if (i < 0 || i >= n || i === front) return
      userPause()
      cards[front].flipT = 0
      front = i
    },
    dispose() {
      disposed = true
      renderer.setAnimationLoop(null)
      io.disconnect()
      ro.disconnect()
      removeEventListener("pointermove", onPointerMove)
      canvas.removeEventListener("pointerdown", onPointerDown)
      canvas.removeEventListener("pointerup", onPointerUp)
      canvas.removeEventListener("pointerleave", onPointerLeave)
      cards.forEach((c) => {
        c.front.material.map?.dispose()
        c.back.material.map?.dispose()
        c.front.material.dispose()
        c.back.material.dispose()
      })
      cardGeo.dispose()
      shadowGeo.dispose()
      shadowMat.dispose()
      kit.dispose()
      bitGeos.forEach((g) => g.dispose())
      Object.values(bitMats).forEach((m) => m.dispose())
      renderer.dispose()
    },
  }
}
