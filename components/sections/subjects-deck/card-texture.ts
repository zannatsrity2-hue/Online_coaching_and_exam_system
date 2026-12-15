/**
 * Canvas drawing for the subject deck's card faces (no three.js here; deck-scene.ts wraps the
 * canvases in textures). Card faces are 512 × 704 px, the same 0.73 ratio as the 3.0 × 4.12 card.
 * Colours and fonts are passed in from the CSS tokens, so nothing is hard-coded.
 */

export const FACE_W = 512
export const FACE_H = 704
const RADIUS = 44

export type DeckPalette = {
  ink: string
  ink2: string
  surface: string
  steel: string
  al2: string
  orange: string
  orangeText: string
  peach: string
}

export type DeckFonts = {
  /** Bangla headings (Anek Bangla, resolved family list). */
  heading: string
  /** Bangla body (Noto Sans Bengali). */
  body: string
  /** Latin and numbers (Poppins). */
  latin: string
}

export type FaceInfo = {
  levelLabel: string
  name: string
  /** "১৪টি অধ্যায়" */
  chapters: string
}

function canvas2d() {
  const c = document.createElement("canvas")
  c.width = FACE_W
  c.height = FACE_H
  const x = c.getContext("2d")
  if (!x) throw new Error("2D canvas unavailable")
  return { c, x }
}

function roundedCard(x: CanvasRenderingContext2D) {
  x.beginPath()
  x.roundRect(6, 6, FACE_W - 12, FACE_H - 12, RADIUS)
}

/** Split text into lines that fit `maxW`, breaking at spaces. */
function wrap(x: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = []
  let line = ""
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word
    if (line && x.measureText(next).width > maxW) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

/** Largest size (down to `min`) at which `text` fits in `maxLines` lines of `maxW`. */
function fitText(x: CanvasRenderingContext2D, text: string, weight: number, family: string, start: number, min: number, maxW: number, maxLines: number) {
  let size = start
  let lines: string[] = []
  for (; size >= min; size -= 4) {
    x.font = `${weight} ${size}px ${family}`
    lines = wrap(x, text, maxW)
    if (lines.length <= maxLines && lines.every((l) => x.measureText(l).width <= maxW)) break
  }
  return { size: Math.max(size, min), lines }
}

/** Small gear (placeholder covers). */
function gear(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  const teeth = 10
  x.save()
  x.translate(cx, cy)
  x.fillStyle = color
  x.beginPath()
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2
    const rr = i % 2 === 0 ? r : r * 0.78
    const a1 = a - Math.PI / (teeth * 2) / 1.6
    const a2 = a + Math.PI / (teeth * 2) / 1.6
    x.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr)
    x.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr)
  }
  x.closePath()
  x.fill()
  x.globalCompositeOperation = "destination-out"
  x.beginPath()
  x.arc(0, 0, r * 0.38, 0, Math.PI * 2)
  x.fill()
  x.restore()
}

/** SSC front: the board book cover with "cover" fit, rounded corners and a thin steel border. */
export function drawCoverFront(img: CanvasImageSource & { width: number; height: number }, p: DeckPalette) {
  const { c, x } = canvas2d()
  x.save()
  roundedCard(x)
  x.clip()
  x.fillStyle = p.al2
  x.fillRect(0, 0, FACE_W, FACE_H)
  // Cover fit: scale to fill, centre, crop the overflow; never stretch.
  const scale = Math.max(FACE_W / img.width, FACE_H / img.height)
  const w = img.width * scale
  const h = img.height * scale
  x.imageSmoothingQuality = "high"
  x.drawImage(img, (FACE_W - w) / 2, (FACE_H - h) / 2, w, h)
  x.restore()
  roundedCard(x)
  x.lineWidth = 4
  x.strokeStyle = p.steel
  x.stroke()
  return c
}

/** SSC front when the cover image is missing: al-2 face, subject name, "SSC" and a steel gear. */
export function drawPlaceholderFront(info: FaceInfo, p: DeckPalette, f: DeckFonts) {
  const { c, x } = canvas2d()
  roundedCard(x)
  x.fillStyle = p.al2
  x.fill()
  x.lineWidth = 4
  x.strokeStyle = p.steel
  x.stroke()
  x.fillStyle = p.ink2
  x.font = `600 30px ${f.latin}`
  x.textBaseline = "top"
  x.fillText(info.levelLabel, 44, 46)
  gear(x, FACE_W / 2, FACE_H * 0.4, 70, p.steel)
  x.textAlign = "center"
  x.textBaseline = "middle"
  x.fillStyle = p.ink
  const { size, lines } = fitText(x, info.name, 800, f.heading, 60, 36, FACE_W - 96, 3)
  lines.forEach((l, i) => x.fillText(l, FACE_W / 2, FACE_H * 0.7 + (i - (lines.length - 1) / 2) * size * 1.25))
  return c
}

/** HSC front: surface face, "HSC" at the top, subject name at the bottom; the 3D model floats in the middle. */
export function drawModelFront(info: FaceInfo, p: DeckPalette, f: DeckFonts) {
  const { c, x } = canvas2d()
  roundedCard(x)
  x.fillStyle = p.surface
  x.fill()
  x.lineWidth = 4
  x.strokeStyle = p.steel
  x.stroke()
  x.fillStyle = p.orangeText
  x.font = `700 30px ${f.latin}`
  x.textBaseline = "top"
  x.fillText(info.levelLabel, 44, 46)
  // Faint ruler ticks under the model area, a nod to the brand motif.
  x.fillStyle = p.steel
  for (let i = 0; i <= 16; i++) {
    const tx = 64 + i * ((FACE_W - 128) / 16)
    x.fillRect(tx, 470, 2, i % 4 === 0 ? 18 : 10)
  }
  x.textAlign = "center"
  x.textBaseline = "middle"
  x.fillStyle = p.ink
  const { size, lines } = fitText(x, info.name, 800, f.heading, 52, 32, FACE_W - 88, 2)
  const y0 = FACE_H - 120 - ((lines.length - 1) * size * 1.2) / 2
  lines.forEach((l, i) => x.fillText(l, FACE_W / 2, y0 + i * size * 1.2))
  return c
}

/** Back (after a flip): ink face, "SSC · পদার্থবিজ্ঞান", big name, chapter count and "টেস্ট শুরু করো →". */
export function drawBack(info: FaceInfo, p: DeckPalette, f: DeckFonts) {
  const { c, x } = canvas2d()
  roundedCard(x)
  x.fillStyle = p.ink
  x.fill()
  x.textBaseline = "top"
  x.fillStyle = p.orange
  x.font = `700 28px ${f.heading}`
  const tag = wrap(x, `${info.levelLabel} · ${info.name}`, FACE_W - 88)[0] ?? info.levelLabel
  x.fillText(tag, 44, 48)
  x.textAlign = "center"
  x.textBaseline = "middle"
  x.fillStyle = p.surface
  const { size, lines } = fitText(x, info.name, 800, f.heading, 72, 40, FACE_W - 96, 3)
  const y0 = FACE_H * 0.45 - ((lines.length - 1) * size * 1.2) / 2
  lines.forEach((l, i) => x.fillText(l, FACE_W / 2, y0 + i * size * 1.2))
  x.globalAlpha = 0.75
  x.font = `600 30px ${f.body}`
  x.fillText(info.chapters, FACE_W / 2, FACE_H - 150)
  x.font = `700 30px ${f.body}`
  x.fillText("টেস্ট শুরু করো →", FACE_W / 2, FACE_H - 100)
  x.globalAlpha = 1
  return c
}
