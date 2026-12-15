/**
 * Bangla display helpers. Data always stays in English digits; convert only when rendering.
 */

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** 2027 → "২০২৭". Works on numbers and on any string (only ASCII digits change). */
export function toBnDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/** "১,০০০+" → "1,000+" (only Bangla digits change). */
export function fromBnDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

/** Zero-pad then convert: (7, 2) → "০৭". */
export function bnPad(n: number, width = 2): string {
  return toBnDigits(String(Math.max(0, Math.trunc(n))).padStart(width, "0"));
}

/** 12500 → "১২,৫০০" (Bangla digits with thousands separators). */
export function bnNumber(n: number, options?: Intl.NumberFormatOptions): string {
  return toBnDigits(new Intl.NumberFormat("en-US", options).format(n));
}

/** 0.8234 → "৮২%" (pass a 0–1 ratio). */
export function bnPercent(ratio: number, fractionDigits = 0): string {
  const v = Math.max(0, Math.min(1, ratio)) * 100;
  return `${toBnDigits(v.toFixed(fractionDigits))}%`;
}

const BN_MONTHS = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
] as const;

const BN_MONTHS_SHORT = [
  "জানু", "ফেব্রু", "মার্চ", "এপ্রি", "মে", "জুন",
  "জুলা", "আগ", "সেপ্টে", "অক্টো", "নভে", "ডিসে",
] as const;

const BN_WEEKDAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"] as const;

/** All dates are shown in Bangladesh time, whatever the device timezone. */
const TZ = "Asia/Dhaka";

function dhakaParts(date: Date | string | number) {
  const d = new Date(date);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", hour12: false, weekday: "short",
  }).formatToParts(d);
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? "";
  const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return {
    year: Number(get("year")),
    month: Number(get("month")) - 1,
    day: Number(get("day")),
    hour: Number(get("hour")) % 24,
    minute: Number(get("minute")),
    weekday: weekdayIndex,
  };
}

export function bnMonth(monthIndex: number, short = false): string {
  return (short ? BN_MONTHS_SHORT : BN_MONTHS)[((monthIndex % 12) + 12) % 12];
}

/** "১৫ ফেব্রুয়ারি ২০২৭" */
export function formatBnDate(date: Date | string | number, opts: { short?: boolean; weekday?: boolean; year?: boolean } = {}): string {
  const p = dhakaParts(date);
  const main = `${toBnDigits(p.day)} ${bnMonth(p.month, opts.short)}${opts.year === false ? "" : ` ${toBnDigits(p.year)}`}`;
  return opts.weekday ? `${BN_WEEKDAYS[p.weekday]}, ${main}` : main;
}

/** "সকাল ১০:০০", "দুপুর ২:৩০", "রাত ৮:০০" */
export function formatBnTime(date: Date | string | number): string {
  const { hour, minute } = dhakaParts(date);
  const period =
    hour < 4 ? "রাত" : hour < 6 ? "ভোর" : hour < 12 ? "সকাল" : hour < 15 ? "দুপুর" : hour < 18 ? "বিকাল" : hour < 20 ? "সন্ধ্যা" : "রাত";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${period} ${toBnDigits(h12)}:${bnPad(minute)}`;
}

export function formatBnDateTime(date: Date | string | number): string {
  return `${formatBnDate(date)}, ${formatBnTime(date)}`;
}

/** 5400 → "১ ঘণ্টা ৩০ মিনিট"; 600 → "১০ মিনিট"; 45 → "৪৫ সেকেন্ড" */
export function formatBnDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const out: string[] = [];
  if (h) out.push(`${toBnDigits(h)} ঘণ্টা`);
  if (m) out.push(`${toBnDigits(m)} মিনিট`);
  if (!h && !m) out.push(`${toBnDigits(sec)} সেকেন্ড`);
  return out.join(" ");
}

/** "৩ মিনিট আগে", "২ দিন আগে" (for notifications and chat). */
export function formatBnRelative(date: Date | string | number, now: number = Date.now()): string {
  const diff = Math.round((now - new Date(date).getTime()) / 1000);
  if (diff < 60) return "এইমাত্র";
  if (diff < 3600) return `${toBnDigits(Math.floor(diff / 60))} মিনিট আগে`;
  if (diff < 86400) return `${toBnDigits(Math.floor(diff / 3600))} ঘণ্টা আগে`;
  if (diff < 86400 * 7) return `${toBnDigits(Math.floor(diff / 86400))} দিন আগে`;
  return formatBnDate(date);
}

/** Split milliseconds into the countdown parts the hero uses. */
export function splitCountdown(ms: number): { days: number; hours: number; minutes: number; seconds: number } {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

/** Bangladesh calendar day as YYYY-MM-DD (for grouping by day). */
export function dhakaDayKey(date: Date | string | number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(date))
}

/** "আজ", "গতকাল", or "সোমবার, ১৫ ডিসেম্বর" for a day key from dhakaDayKey(). */
export function formatBnDayLabel(dayKey: string, now: number = Date.now()): string {
  if (dayKey === dhakaDayKey(now)) return "আজ"
  if (dayKey === dhakaDayKey(now - 86_400_000)) return "গতকাল"
  return formatBnDate(`${dayKey}T12:00:00+06:00`, { weekday: true })
}

/** ISO time → value for an <input type="datetime-local">, in Bangladesh time whatever the device timezone. */
export function toDhakaInput(iso?: string): string {
  if (!iso) return ""
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value])
  )
  return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}`
}

/** A datetime-local value read as Bangladesh time → ISO. */
export const fromDhakaInput = (v: string): string => new Date(`${v}:00+06:00`).toISOString()
