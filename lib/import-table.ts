/**
 * Read a spreadsheet the teacher uploads (CSV or Excel .xlsx) into rows of strings.
 * No extra library: CSV is parsed by hand and .xlsx (a zip of XML files) is unzipped with the
 * browser's built-in DecompressionStream and read with DOMParser.
 */

/** RFC 4180-style CSV: quoted fields, escaped quotes (""), commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "")
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ",") {
      row.push(cell)
      cell = ""
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else cell += ch
  }
  if (cell !== "" || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""))
}

/** Quote a value for CSV output. */
export const csvCell = (v: string | number) => {
  const s = String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Build a CSV (with a UTF-8 BOM so Excel shows Bangla correctly) and download it. */
export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = "﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/* ------------------------------------------------------------------ */
/* Minimal .xlsx reader                                                 */
/* ------------------------------------------------------------------ */
async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** Read the files we need out of a zip archive. */
async function unzip(buf: ArrayBuffer, want: (name: string) => boolean): Promise<Map<string, string>> {
  const view = new DataView(buf)
  const bytes = new Uint8Array(buf)
  let eocd = -1
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65_557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error("not a zip")
  const count = view.getUint16(eocd + 10, true)
  let p = view.getUint32(eocd + 16, true)
  const dec = new TextDecoder()
  const out = new Map<string, string>()
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) break
    const method = view.getUint16(p + 10, true)
    const compSize = view.getUint32(p + 20, true)
    const nameLen = view.getUint16(p + 28, true)
    const extraLen = view.getUint16(p + 30, true)
    const commentLen = view.getUint16(p + 32, true)
    const local = view.getUint32(p + 42, true)
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen))
    if (want(name)) {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
      const raw = bytes.subarray(start, start + compSize)
      const data = method === 0 ? raw : method === 8 ? await inflateRaw(raw) : null
      if (data) out.set(name, dec.decode(data))
    }
    p += 46 + nameLen + extraLen + commentLen
  }
  return out
}

const colIndex = (ref: string) => {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? "A"
  return [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1
}

/** First worksheet of an .xlsx file as rows of strings. */
export async function parseXlsx(buf: ArrayBuffer): Promise<string[][]> {
  const files = await unzip(buf, (n) => n === "xl/sharedStrings.xml" || /^xl\/worksheets\/sheet\d+\.xml$/.test(n))
  const sheetName = [...files.keys()].filter((n) => n.startsWith("xl/worksheets/")).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))[0]
  if (!sheetName) throw new Error("no sheet")
  const parser = new DOMParser()
  const shared: string[] = []
  const ss = files.get("xl/sharedStrings.xml")
  if (ss) {
    const doc = parser.parseFromString(ss, "application/xml")
    for (const si of Array.from(doc.getElementsByTagName("si"))) {
      shared.push(Array.from(si.getElementsByTagName("t")).map((t) => t.textContent ?? "").join(""))
    }
  }
  const sheet = parser.parseFromString(files.get(sheetName) as string, "application/xml")
  const rows: string[][] = []
  for (const r of Array.from(sheet.getElementsByTagName("row"))) {
    const row: string[] = []
    for (const c of Array.from(r.getElementsByTagName("c"))) {
      const type = c.getAttribute("t")
      const v = c.getElementsByTagName("v")[0]?.textContent ?? ""
      const value =
        type === "s" ? (shared[Number(v)] ?? "") : type === "inlineStr" ? Array.from(c.getElementsByTagName("t")).map((t) => t.textContent ?? "").join("") : v
      row[colIndex(c.getAttribute("r") ?? "A")] = value
    }
    rows.push(Array.from(row, (x) => x ?? ""))
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""))
}

/** CSV or .xlsx → rows. Throws a Bangla message for anything else. */
export async function readTable(file: File): Promise<string[][]> {
  const name = file.name.toLowerCase()
  if (name.endsWith(".csv") || file.type === "text/csv") return parseCsv(await file.text())
  if (name.endsWith(".xlsx")) {
    try {
      return await parseXlsx(await file.arrayBuffer())
    } catch {
      throw new Error("Excel ফাইলটা পড়া গেল না। ফাইলটা .xlsx হিসেবে আবার সেভ করে দেখো, অথবা CSV দাও।")
    }
  }
  throw new Error("শুধু .csv বা .xlsx ফাইল দেওয়া যাবে।")
}
