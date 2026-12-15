# Exam Coaching Web — Frontend Spec

This file is the single source of truth for the frontend of `exam-coaching-web`.
Read it fully before every task. Follow the design system exactly. Build in the phases listed at the bottom, one phase per request, and stop after each phase.

---

## 1. What the product is

An exam-centred website for SSC and HSC students in Bangladesh, run by a coaching center.
Core loop: a student reads a chapter from the book → comes to the site → takes a chapter test → sees accuracy by chapter and topic → retests mistakes → climbs the leaderboard.

Roles: **Student**, **Teacher**, **Admin**. Public visitors can see the public pages only.

Backend (Django REST Framework) is NOT ready. Build the whole frontend against a mock API layer (section 5) so it can be switched to the real API later by changing one file.

---

## 2. Tech stack (use exactly this)

- The existing **Next.js App Router** project in this repo, **TypeScript strict** (no `any`). Check `package.json` for installed versions and work with them.
- **Tailwind CSS**. If Tailwind v4 is installed, define tokens with `@theme` in `app/globals.css`; if v3, extend `tailwind.config.ts`.
- **shadcn/ui** for base components (button, input, form, dialog, sheet, tabs, dropdown-menu, accordion, table, badge, avatar, toast/sonner, skeleton, progress, tooltip, select, checkbox, radio-group). Restyle them to the tokens below. Do not leave default shadcn colours anywhere.
- **lucide-react** icons.
- **react-hook-form + zod** for every form. Error messages in Bangla.
- **@tanstack/react-query** for data fetching and caching.
- **recharts** for charts.
- **katex** for math in questions and solutions (render `$...$` inline and `$$...$$` block).
- **three** (npm) for the hero only.
- Fonts via `next/font/google`: **Poppins** (500/600/700/800), **Anek Bangla** (500/600/700/800), **Noto Sans Bengali** (400/500/600/700). Expose as CSS variables.

Do not add other UI libraries without asking.

---

## 3. Design system (taken from the hero: `design/hero-countdown.html`)

### 3.1 Visual idea
A precision instrument: brushed aluminium greys, near-black ink, and one signal orange. Motifs from the hero that should repeat across the site: ruler tick marks with an orange needle, flip-counter digits, small gear shapes, segmented controls. Calm, clean, lots of white space. Orange is used sparingly, for the one thing that matters on each screen.

### 3.2 Colour tokens (use these names everywhere; never hard-code hex in components)

| Token | Hex | Use |
|---|---|---|
| `al-0` | `#f3f4f5` | Top of hero gradient, lightest surface |
| `al` | `#e9eaec` | Page background |
| `al-2` | `#d9dbdf` | Section bands, dividers, bottom of hero gradient |
| `surface` | `#ffffff` | Cards, inputs, segmented controls, tables |
| `steel` | `#c9ccd2` | Borders, disabled states, gear details |
| `ink` | `#111214` | Main text, dark buttons, sidebars, active segment |
| `ink-hover` | `#2a2c30` | Hover on dark buttons |
| `ink-2` | `#55585f` | Secondary text, labels, inactive tabs |
| `orange` | `#ff4f00` | Brand accent: main CTA, needle, highlighted words, active indicators, focus ring |
| `orange-hover` | `#e64600` | Hover on orange buttons |
| `orange-text` | `#b33800` | Orange text smaller than 24px (contrast-safe on `al` and `surface`) |
| `orange-tint` | `#fff1ea` | Very light orange backgrounds (badges, selected rows) |
| `peach` | `#ffd2bf` | Subtle highlight borders, hover tints |
| `success` | `#15803d` | Correct answer, mastery "Strong" |
| `success-tint` | `#dcfce7` | Correct answer background |
| `danger` | `#be123c` | Wrong answer, errors, timer under 1 minute |
| `danger-tint` | `#ffe4e6` | Wrong answer background |
| `warn` | `#b45309` | Mastery "Average", timer under 5 minutes |
| `warn-tint` | `#fef3c7` | Average background |

Contrast rules:
- `#ff4f00` with white text passes only as large text. Orange buttons therefore use 18px / 700 text. For small actions use the ink button.
- Orange text below 24px uses `orange-text`. Pure `orange` text only for large headings (like the hero `<b>`).
- Correct/wrong must never rely on colour alone: always add an icon (check / cross) and a text label.

### 3.3 Typography
- Bangla text: headings in **Anek Bangla** (700–800), body in **Noto Sans Bengali**.
- Latin text and all numbers (timers, scores, ranks, stats): **Poppins**, with `font-variant-numeric: tabular-nums`.
- Scale: h1 `clamp(38px,5vw,64px)` / line-height 1.05; h2 `clamp(28px,3.4vw,40px)`; h3 22px; body 16px / 1.6; small 13–14px.
- Show numbers in Bangla digits in the UI (use a `toBnDigits()` helper, like `BN()` in the hero). Keep data in English digits.

### 3.4 Shape, depth, spacing
- Container: `max-width: 1240px`, side padding 24px (16px on mobile).
- Radius: buttons 8px, segmented control 10px (inner buttons 7px), cards 12px, inputs 8px.
- Card: `surface` background, `box-shadow: 0 1px 0 rgba(0,0,0,.06), inset 0 0 0 1px rgba(0,0,0,.08)`. Hover: lift 2px and border `peach`.
- Buttons: min-height 46px, padding 10px 22px, weight 600. Variants: `dark` (ink), `orange`, `outline` (surface + steel border), `ghost`.
- Focus ring: 2px `orange` with 2px offset on every interactive element.
- Section spacing: 80px desktop, 56px mobile.

### 3.5 Reusable brand components (build these first, in `components/brand/`)
- `Logo`: the ring-with-orange-hand mark from the hero + site name from config.
- `SegTabs`: the hero's segmented control (white track, ink active pill). Used for SSC/HSC switch, Daily/Weekly/Monthly, test types, etc. Accessible as `role="tablist"`.
- `Ruler`: the hero's ruler with ticks and orange needle + label. Reused as the progress bar for accuracy, exam progress and "time used".
- `FlipDigits`: 2D CSS flip-digit counter (same look as the 3D blocks, dark tiles, white Poppins digits, orange colon dots). Used in the exam timer, live-exam countdowns and the hero fallback.
- `MasteryBadge`: Weak / Average / Strong (দুর্বল / মাঝারি / শক্তিশালী) with the tint colours.
- `StatusBadge`: লাইভ এখন (orange, pulsing dot), শীঘ্রই, শেষ হয়েছে, রেজিস্ট্রেশন চলছে.
- `GearDecor`: small SVG gear, used as a light decoration in empty states and section corners.
- `EmptyState`, `ErrorState`, page-level `Skeleton` patterns.

### 3.6 Motion
Short and purposeful: 150–250ms ease. Flip animation on changing digits. Needle slides with `transition: left .8s ease`. Respect `prefers-reduced-motion` everywhere.

---

## 4. Reference sites (borrow layout patterns only)

Do not copy their text, logos, images or colours. Only the patterns below.

- **10 Minute School**: Bangla-first UI; exam/course cards grouped by level (SSC / HSC) with status badges; a free-class CTA under the card grid; a benefits list for students; Bangla testimonials with name and school; a rich footer with phone, email and links.
- **Programming Hero**: a simple navbar; a large stats row of three numbers; success-story cards with photo, quote, name and institution; a short mission section with address and support hours.
- **BYJU'S FutureSchool**: a level selector inside or right under the hero (here: SSC / HSC / ভর্তি); one main CTA repeated through the page; trust signals near CTAs; a teachers section; an FAQ.

---

## 5. Architecture and conventions

```
app/
  (public)/            page.tsx (home), about/, login/, register/, forgot-password/
  (student)/           dashboard/, subjects/, subjects/[subjectId]/, chapters/[chapterId]/,
                       exams/[examId]/instructions/, exams/[examId]/take/, results/[attemptId]/,
                       history/, live-exams/, progress/, mistakes/, leaderboard/, doubts/,
                       doubts/[doubtId]/, videos/, videos/[videoId]/, chat/, notifications/, profile/
  (teacher)/teacher/   dashboard/, questions/, questions/new/, questions/[id]/edit/, questions/import/,
                       exams/, exams/new/, exams/[id]/edit/, exams/[id]/report/, students/[id]/,
                       doubts/, videos/, chat/, notifications/, profile/
  (admin)/admin/       dashboard/, users/, batches/, syllabus/, notices/, reports/, moderation/, settings/
  not-found.tsx
components/ brand/ ui/ (shadcn) sections/ (home sections) exam/ charts/ layout/
lib/ api.ts  mock/  query-keys.ts  utils.ts  bn.ts (toBnDigits, Bangla date formatting)
config/ site.ts      (brand name, contact, social links, exam dates, feature flags)
types/  user.ts exam.ts question.ts syllabus.ts leaderboard.ts chat.ts notification.ts
design/ hero-countdown.html  (the original hero; reference only, do not import)
```

- **API layer**: every data call goes through `lib/api.ts`. When `NEXT_PUBLIC_USE_MOCK=true` it returns typed data from `lib/mock/*` with a 300–600ms delay; otherwise it calls `NEXT_PUBLIC_API_URL` (Django). Components never import mock data directly.
- **Types** mirror the planned Django models: User(role, batch), Batch, Subject, Chapter, Topic, Question(level, chapter, topic, source, difficulty, options, correct, explanation), Exam(type: practice|live, duration, start, end, batch, settings), Attempt, AttemptAnswer(choice, isCorrect, timeSpentSec), Doubt, Message, Notification, Video.
- **Mock auth**: an `AuthProvider` storing `{user, role}`. In mock mode the login page shows a small "ডেমো হিসেবে দেখো" switch (Student / Teacher / Admin) so every dashboard can be previewed. Route groups check role and redirect.
- **Config**: brand name defaults to `Countdown` (from the hero) and is read from `config/site.ts`, so it can be renamed in one place. Contact phone, email, address, Facebook and YouTube URLs are placeholders in the same file.
- Every data page has loading (skeleton), empty and error states.
- Mobile-first. Test at 360px, 768px and 1280px widths. Most students use low-end Android phones: keep JS small, lazy-load heavy parts (three, recharts, katex).
- Accessibility: semantic landmarks, labelled inputs, keyboard support for exam answering (1–4 / A–D keys choose an option, ← → move between questions), visible focus.
- UI copy in Bangla. Code, routes and identifiers in English.
- Placeholder content must look like placeholders (e.g. "শিক্ষার্থীর নাম", "০০০+"). Never invent real-looking reviews, student names, results or statistics. Testimonial and stats sections hide automatically when their data list is empty.

---

## 6. Layouts

- **Public layout**: hero-style top nav (Logo, links, dark "লগইন" button, orange "ফ্রি রেজিস্টার"), footer.
- **Student layout**: top bar on desktop (Logo, nav, notification bell with count, avatar menu); **bottom tab bar on mobile** (হোম, বিষয়, লাইভ, র‍্যাংক, প্রোফাইল). The exam room uses a focused layout with no navigation.
- **Teacher and Admin layouts**: ink sidebar (white text, orange active indicator bar) + `al` content area + top bar with search and avatar. Sidebar collapses into a sheet on mobile.

---

## 7. All pages (42) with purpose and key content

### Public (6)
1. **Home `/`**
   - **Hero**: port `design/hero-countdown.html` into a client component `HeroCountdown`, loaded with `next/dynamic` and `ssr:false`, using the `three` npm package. Keep the look and behaviour identical (3D flip counter, gears, drag-to-rotate, ruler with needle, SSC/HSC/ভর্তি segmented control, Bangla digits). Move the `EXAMS` array into `config/site.ts`. Replace the hero nav links with the site nav. Orange CTA: "ফ্রি মডেল টেস্ট দাও →" → `/register`. Keep the note that dates are samples. If WebGL is missing or reduced motion is on, render the same numbers with `FlipDigits` (2D).
   - **Stats row** (three large Poppins numbers over a ruler line): প্রশ্ন, শিক্ষার্থী, পরীক্ষা নেওয়া হয়েছে. Values come from config; hidden if empty.
   - **How it works**: three steps পড়ো → পরীক্ষা দাও → ভুল ঠিক করো, connected by a ruler line with the needle on step 2.
   - **Level selector + subjects**: `SegTabs` SSC / HSC, then subject cards (icon, name, chapter count, "টেস্ট শুরু করো"). Free-test CTA under the grid.
   - **Upcoming live exams**: cards with `StatusBadge`, date, time, duration, number of questions, a `FlipDigits` countdown, and a register button.
   - **Features**: accuracy tracker, mistake notebook, doubt solving, video classes. Each card has a small product-style illustration built from the brand components (a mini ruler, mini mastery badges and so on).
   - **Leaderboard preview**: top 5 this week, `SegTabs` দৈনিক / সাপ্তাহিক / মাসিক, link to the full leaderboard (login required).
   - **Teachers**: cards with initials avatar, name, subject, institution.
   - **Testimonials**: Bangla quote, name, school. Hidden when empty.
   - **FAQ**: shadcn accordion, 6–8 questions (registration, is it free, when live exams run, where results appear, how accuracy is calculated, how to ask a doubt).
   - **Final CTA band** (ink background, orange button) + **Footer**: logo, short about, link groups, contact (phone, email, address), Facebook and YouTube icons, copyright.
2. **About and contact `/about`**: mission, how the coaching center works, teachers, address with a Google Maps iframe, phone, email, office hours, contact form (mock submit with toast).
3. **Login `/login`**: phone (BD format `01XXXXXXXXX`) or email + password, show/hide password, "পাসওয়ার্ড ভুলে গেছো?", link to register, demo role switch in mock mode. Split layout on desktop: form on one side, an `al-2` panel with a ruler/gear illustration and one line of copy on the other.
4. **Register `/register`**: multi-step form with a `Ruler` as the step indicator. Step 1: name, phone, email (optional), password + confirm. Step 2: level (SSC/HSC), exam year, institution, batch code (optional). Step 3: review + terms checkbox. Students only.
5. **Forgot password `/forgot-password`**: three steps in one page: phone/email → 6-digit OTP input (mock) → new password. Success redirects to login.
6. **404 `not-found.tsx`**: a ruler with the needle off the scale, "পৃষ্ঠাটি খুঁজে পাওয়া যায়নি", buttons to Home and Dashboard.

### Student (15)
7. **Dashboard**: greeting, next live exam with `FlipDigits`, "শেষ অধ্যায় চালিয়ে যাও", overall accuracy `Ruler`, current rank, weak topics (top 3), streak counter, recent results.
8. **Subjects**: `SegTabs` SSC/HSC, subject cards with overall accuracy per subject.
9. **Chapter list**: chapters of one subject, each with `MasteryBadge`, accuracy %, number of tests taken, and a quick-test button.
10. **Chapter detail**: test types as cards (কুইক টেস্ট ১০ MCQ / ১০ মিনিট, পূর্ণ অধ্যায় ২৫ MCQ, বোর্ড প্রশ্ন), the student's history on this chapter, topic list with accuracy, linked video classes.
11. **Exam instructions**: number of questions, time, marks, negative marking (if any), rules (one attempt for live exams, no tab switching, auto-submit). Checkbox "নিয়ম পড়েছি" enables an orange "শুরু করো" button.
12. **Exam room** (focused layout): sticky header with the `FlipDigits` timer (turns `warn` under 5 min, `danger` under 1 min), progress `Ruler`, question palette (answered, skipped, marked for review, current), one question per screen on mobile with a list option on desktop, KaTeX support, Bangla text, option images, "রিভিউর জন্য চিহ্নিত করো", submit with a confirmation dialog showing the unanswered count, auto-submit at 0. Save answers to `localStorage` (wrapped in try/catch) so a refresh does not lose them. Warn on `beforeunload`. Count tab switches with `visibilitychange` and show a warning.
13. **Result and solutions**: score, accuracy `Ruler`, time taken, rank in this exam (live only), correct/wrong/skipped counts, topic breakdown chart, then every question with the student's answer, the correct answer (icon + colour + label), explanation and an "সন্দেহ জিজ্ঞেস করো" button that opens a doubt dialog. Buttons: retest mistakes, back to chapter.
14. **Exam history**: table/cards of all attempts, filter by subject and type, link to each result.
15. **Live exams**: `SegTabs` চলমান / আসন্ন / শেষ, cards with `StatusBadge` and countdown.
16. **Accuracy and progress**: accuracy by subject → chapter → topic (drill-down), weak topics list, progress line chart over time, time spent per question, `MasteryBadge` grid of all chapters.
17. **Mistake notebook**: all wrongly answered questions grouped by subject/chapter, filter, "শুধু ভুলগুলো আবার দাও" creates a practice test from them, mark as "শিখে ফেলেছি".
18. **Leaderboard**: `SegTabs` দৈনিক / সাপ্তাহিক / মাসিক, filters for batch and subject, podium for the top 3 (orange for 1st), list to 10, and the student's own row pinned at the bottom even when outside the top 10.
19. **Doubts**: list of the student's doubts with status (উত্তর পাওয়া গেছে / অপেক্ষমাণ); `doubts/[doubtId]` shows the original question card and the thread with teacher replies.
20. **Video classes**: grid by subject and chapter, with filters and a watched indicator.
21. **Video player**: embedded unlisted YouTube player, title, teacher, chapter, notes, and "এই অধ্যায়ের টেস্ট দাও" next to it.

### Shared by Student and Teacher (3)
22. **Batch chat**: room list on the left (one per batch), messages, input with emoji and image, teacher badge on teacher messages, report-message action, and a locked banner "লাইভ পরীক্ষা চলছে — চ্যাট বন্ধ" while a live exam runs. Mock real-time with polling for now; keep the socket logic behind one hook `useChatRoom()`.
23. **Notifications**: grouped by day, unread dot, mark all as read, each links to its target.
24. **Profile and settings**: photo, name, institution, batch, level, change password, notification preferences, and "show my name on leaderboard" toggle.

### Teacher (10)
25. **Dashboard**: pending doubts count, upcoming exams for the teacher's batches, last exam average, a quick "নতুন প্রশ্ন" button.
26. **Question bank**: data table with search and filters (level, subject, chapter, topic, source, difficulty), bulk select, preview drawer with KaTeX render.
27. **Add / edit question**: Bangla/English text with live KaTeX preview, image upload (mock), 4 options, correct answer, explanation, level, subject → chapter → topic cascading selects (required), source (বোর্ড + সাল / স্কুল / কলেজ).
28. **Import questions**: drag-and-drop Excel/CSV, a downloadable template, a preview table with row errors highlighted, then confirm import.
29. **Exams list**: `SegTabs` খসড়া / নির্ধারিত / লাইভ / শেষ, cards or table with batch, date and participants.
30. **Create / edit exam**: stepper (details → questions → settings → review). Questions chosen manually from the bank or randomly by chapter and count. Settings: duration, start/end, batch, marks, negative marking, shuffle questions and options, one attempt.
31. **Exam report**: summary stats, score distribution chart, per-question correct rate (lowest first, highlighted), student list with scores and export to CSV.
32. **Student performance**: one student's accuracy, weak topics, history and progress chart.
33. **Doubts inbox**: open doubts oldest first, filters, reply panel with the question shown above, mark resolved.
34. **Manage video classes**: add a YouTube link, title, chapter, batch, notes; list with edit/delete.

### Admin (8)
35. **Dashboard**: total students, active today, exams this week, pending reports, small charts.
36. **Users**: tabs for students and teachers, table with search, add/edit dialog, block, reset password.
37. **Batches and enrollments**: create batches, assign teachers and students (transfer list or multi-select).
38. **Syllabus**: tree editor Level → Subject → Chapter → Topic with add, rename, reorder and delete.
39. **Notices**: compose a notice, choose audience (all / batch), schedule, list of sent notices. Teachers can also open this page for their own batches.
40. **Reports**: batch comparison, subject averages, participation over time, date-range filter, export.
41. **Chat moderation**: reported messages with context, delete / mute user / dismiss.
42. **Site settings**: brand name, hero exam dates, homepage stats, teachers, testimonials, FAQ, contact details, social links, leaderboard rules.

---

## 8. Quality bar for every phase

- `npm run lint` and `npm run build` pass with zero errors.
- No hard-coded colours or fonts outside the token files.
- Every page works at 360px, 768px and 1280px.
- Loading, empty and error states exist for every data page.
- Public pages score 90+ on Lighthouse (Performance, Accessibility, Best Practices, SEO) on mobile. Add page metadata (title, description, Open Graph) in Bangla.
- After finishing a phase: list the files created, what is mocked, anything left as TODO, then stop and wait.

---

## 9. Build phases

- **Phase 0 – Foundation**: install the packages, set up fonts and tokens, shadcn restyle, brand components (3.5), `lib/api.ts` + mock layer, `config/site.ts`, types, AuthProvider, the four layouts, `not-found.tsx`. Make a `/styleguide` page (dev only) showing every token and component.
- **Phase 1 – Public pages**: pages 1–6, including the ported 3D hero.
- **Phase 2 – Student exam flow**: pages 7–15.
- **Phase 3 – Student progress and community**: pages 16–24.
- **Phase 4 – Teacher panel**: pages 25–34.
- **Phase 5 – Admin panel**: pages 35–42.
- **Phase 6 – Polish**: responsive and accessibility audit, Lighthouse fixes, consistent copy, remove dead code, write a README section on switching from mock to the real API.
