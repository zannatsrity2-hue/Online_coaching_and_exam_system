/* Colour and type samples. Class names are written out in full so Tailwind generates them. */

const swatches = [
  { name: "al-0", hex: "#f3f4f5", use: "হিরো গ্রেডিয়েন্টের উপরের অংশ", cls: "bg-al-0" },
  { name: "al", hex: "#e9eaec", use: "পেজের ব্যাকগ্রাউন্ড", cls: "bg-al" },
  { name: "al-2", hex: "#d9dbdf", use: "সেকশন ব্যান্ড, ডিভাইডার", cls: "bg-al-2" },
  { name: "surface", hex: "#ffffff", use: "কার্ড, ইনপুট, টেবিল", cls: "bg-surface" },
  { name: "steel", hex: "#c9ccd2", use: "বর্ডার, ডিজেবলড", cls: "bg-steel" },
  { name: "ink", hex: "#111214", use: "মূল লেখা, ডার্ক বাটন, সাইডবার", cls: "bg-ink" },
  { name: "ink-hover", hex: "#2a2c30", use: "ডার্ক বাটনের হোভার", cls: "bg-ink-hover" },
  { name: "ink-2", hex: "#55585f", use: "সেকেন্ডারি লেখা", cls: "bg-ink-2" },
  { name: "orange", hex: "#ff4f00", use: "মূল CTA, নিডল, ফোকাস রিং", cls: "bg-orange" },
  { name: "orange-hover", hex: "#e64600", use: "অরেঞ্জ বাটনের হোভার", cls: "bg-orange-hover" },
  { name: "orange-text", hex: "#b33800", use: "২৪px-এর ছোট অরেঞ্জ লেখা", cls: "bg-orange-text" },
  { name: "orange-tint", hex: "#fff1ea", use: "হালকা অরেঞ্জ ব্যাকগ্রাউন্ড", cls: "bg-orange-tint" },
  { name: "peach", hex: "#ffd2bf", use: "হাইলাইট বর্ডার, হোভার", cls: "bg-peach" },
  { name: "success", hex: "#15803d", use: "সঠিক উত্তর, শক্তিশালী", cls: "bg-success" },
  { name: "success-tint", hex: "#dcfce7", use: "সঠিক উত্তরের ব্যাকগ্রাউন্ড", cls: "bg-success-tint" },
  { name: "danger", hex: "#be123c", use: "ভুল উত্তর, এরর, ১ মিনিটের কম", cls: "bg-danger" },
  { name: "danger-tint", hex: "#ffe4e6", use: "ভুল উত্তরের ব্যাকগ্রাউন্ড", cls: "bg-danger-tint" },
  { name: "warn", hex: "#b45309", use: "মাঝারি, ৫ মিনিটের কম", cls: "bg-warn" },
  { name: "warn-tint", hex: "#fef3c7", use: "মাঝারির ব্যাকগ্রাউন্ড", cls: "bg-warn-tint" },
] as const

export function ColorTokens() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {swatches.map((s) => (
        <li key={s.name} className="card-brand overflow-hidden">
          <div className={`h-16 ${s.cls} shadow-[inset_0_-1px_0_rgb(0_0_0/0.08)]`} />
          <div className="space-y-0.5 p-3">
            <p className="num text-sm font-semibold">{s.name}</p>
            <p className="num text-xs text-ink-2 uppercase">{s.hex}</p>
            <p className="text-xs text-ink-2">{s.use}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function TypeScale() {
  return (
    <div className="card-brand space-y-5 p-6">
      <div>
        <p className="num mb-1 text-xs text-ink-2">h1 · clamp(38px, 5vw, 64px) · Anek Bangla 800</p>
        <p className="text-h1">
          <b className="text-orange">HSC ২০২৭</b> পরীক্ষা শুরু হতে বাকি
        </p>
      </div>
      <div>
        <p className="num mb-1 text-xs text-ink-2">h2 · clamp(28px, 3.4vw, 40px)</p>
        <p className="text-h2">অধ্যায়ভিত্তিক পরীক্ষা দাও</p>
      </div>
      <div>
        <p className="num mb-1 text-xs text-ink-2">h3 · 22px</p>
        <p className="text-h3">ভুলের খাতা</p>
      </div>
      <div>
        <p className="num mb-1 text-xs text-ink-2">body · 16px / 1.6 · Noto Sans Bengali (Latin in Poppins)</p>
        <p className="max-w-2xl">
          প্রতিদিন কত সময় হাতে আছে সেটা চোখের সামনে থাকলে পড়ার রুটিন ঠিক রাখা সহজ হয়। Mixed Latin text uses Poppins.
        </p>
      </div>
      <div>
        <p className="num mb-1 text-xs text-ink-2">small · 13–14px · ink-2</p>
        <p className="text-sm text-ink-2">তারিখগুলো নমুনা; বোর্ডের রুটিন প্রকাশের পর বদলাবে</p>
      </div>
      <div>
        <p className="num mb-1 text-xs text-ink-2">numbers · Poppins · tabular-nums</p>
        <p className="num text-3xl font-bold">
          1234567890 · ১২৩৪৫৬৭৮৯০ · 82.5%
        </p>
      </div>
      <div>
        <p className="num mb-1 text-xs text-ink-2">orange-text · small orange text</p>
        <p className="text-sm font-semibold text-orange-text">ছোট অরেঞ্জ লেখা সবসময় orange-text টোকেনে</p>
      </div>
    </div>
  )
}
