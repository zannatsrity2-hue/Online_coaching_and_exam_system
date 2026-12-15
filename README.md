# Countdown — exam coaching web

A Bangla-first exam site for SSC and HSC students. A student reads a chapter, takes a chapter test, sees accuracy by chapter and topic, retests mistakes and climbs the leaderboard. Teachers build question banks and exams; admins run users, batches, syllabus, notices, reports, chat moderation and site settings.

The full product spec is in [`CLAUDE.md`](CLAUDE.md). The original hero design is in [`design/hero-countdown.html`](design/hero-countdown.html) (reference only).

**Stack:** Next.js (App Router) · TypeScript strict · Tailwind CSS v4 tokens · shadcn/ui · react-hook-form + zod · TanStack Query · recharts · KaTeX · three.js (hero only).

## Run it

```bash
npm install
cp .env.example .env.local   # mock mode is the default
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build (must pass with zero errors) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (must pass with zero errors) |

`/styleguide` shows every colour token and brand component. It exists only in development.

### Demo logins (mock mode)

On `/login`, the **ডেমো হিসেবে দেখো** buttons sign you in as a student, teacher or admin, so every panel can be previewed without a backend. In mock mode everything a demo user does (attempts, doubts, edits) is saved in the browser under the `localStorage` key `countdown.mockdb.v2`. To start fresh, run this in the browser console:

```js
localStorage.removeItem("countdown.mockdb.v2")
```

## Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_USE_MOCK` | `true` | `true`: data comes from `lib/mock`. `false`: calls the Django API. Anything other than `false` means mock. |
| `NEXT_PUBLIC_API_URL` | — | Django REST base URL, e.g. `https://api.example.com/api`. Used only when mock is off. |
| `NEXT_PUBLIC_SITE_URL` | Vercel production domain, else `http://localhost:3000` | Public URL, used for Open Graph links, `sitemap.xml` and `robots.txt`. On Vercel it defaults to the project's production domain; set it only for a custom domain. |

These are `NEXT_PUBLIC_` variables, so they are built into the JavaScript: **rebuild after changing them** (on Vercel, redeploy).

## Project layout

```
app/(public)    home, about, login, register, forgot-password
app/(student)   dashboard, subjects, exams, results, progress, leaderboard, doubts, videos, chat…
app/(teacher)   /teacher/* — question bank, exams, reports, doubts inbox, videos, notices
app/(admin)     /admin/*   — users, batches, syllabus, notices, reports, moderation, settings
components/     brand/ (Logo, Ruler, FlipDigits, SegTabs…), ui/ (shadcn), and one folder per area
config/site.ts  brand name, contact details, hero exam dates, homepage stats, feature flags
lib/api.ts      the ONLY place that fetches data (mock or real)
lib/mock/       typed mock data and mock business rules
types/          shared types that mirror the planned Django models
```

Components never import `lib/mock` directly; they call `api.*` through TanStack Query (keys in `lib/query-keys.ts`).

## Switching from the mock to the real Django API

The switch is one environment variable, because every call already has both paths in `lib/api.ts`:

```ts
list: () => (USE_MOCK ? mock(() => …) : request<Doubt[]>("/doubts/")),
```

### 1. Point the frontend at Django

```env
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_API_URL=https://api.example.com/api
NEXT_PUBLIC_SITE_URL=https://your-site.example.com
```

Rebuild. With mock off, `lib/mock` is never loaded (it is imported lazily), so it does not ship to students.

### 2. What Django has to provide

**Request format** (see `request()` in `lib/api.ts`):

- JSON in and out. `Accept: application/json`, and `Content-Type: application/json` when there is a body.
- **Auth:** DRF token authentication. The frontend sends `Authorization: Token <token>`. `POST /auth/login/` and `POST /auth/register/` must return `{ user, token }` (the `AuthSession` type in `types/user.ts`).
- **Errors:** any non-2xx status becomes an `ApiError`. The UI shows a Bangla message for 401, 403, 404 and others, and keeps the response body in `error.details` for field errors.
- **`204 No Content`** is accepted for deletes.
- **Lists are plain arrays**, not DRF paginated objects. Either turn pagination off for these views, or unwrap `results` in `request()`.
- **Field names are camelCase** as in `types/*.ts` (e.g. `subjectId`, `timeSpentSec`). Use a camelCase renderer/parser (such as `djangorestframework-camel-case`) or map them in `request()`.
- **Dates** are ISO 8601 strings in UTC. The UI converts to Bangladesh time itself.
- **CORS:** allow the site's origin (`NEXT_PUBLIC_SITE_URL`) and the `Authorization` header.

**Endpoints.** `lib/api.ts` is the source of truth for every path, method, query parameter and response type. Summary:

| Area | Endpoints |
|---|---|
| Auth & profile | `POST /auth/login/` · `POST /auth/register/` · `GET/PATCH /auth/me/` · `POST /auth/password/` · `GET/PUT /auth/me/notification-prefs/` · `POST /auth/otp/` · `POST /auth/otp/verify/` · `POST /auth/reset-password/` |
| Public site | `GET /site/public/` · `POST /site/contact/` |
| Syllabus | `GET /syllabus/tree/` · `GET /subjects/` `/subjects/:id/` · `GET /chapters/` `/chapters/:id/` · `GET /topics/` |
| Exams & attempts | `GET /exams/` `/exams/:id/` `/exams/:id/questions/` · `POST /exams/:id/register/` · `POST /exams/:id/submit/` · `POST /chapters/:id/tests/` · `POST /attempts/:id/retest/` · `GET /attempts/` `/attempts/:id/` |
| Progress | `GET /progress/overview/` `/progress/report/` `/progress/chapters/` `/progress/topics/` · `GET /mistakes/` · `POST /mistakes/:questionId/learned/` · `POST /mistakes/practice/` · `GET /leaderboard/` |
| Community | `GET /batches/mine/` · `GET/POST /doubts/` · `GET /doubts/:id/` · `POST /doubts/:id/replies/` · `GET /videos/` `/videos/:id/` · `POST /videos/:id/watched/` · `GET /notifications/` · `POST /notifications/read-all/` · `POST /notifications/:id/read/` |
| Chat | `GET /chat/rooms/` · `GET/POST /chat/rooms/:id/messages/` (`?after=` for new ones) · `POST /chat/messages/:id/report/` |
| Teacher | `GET/POST /questions/` · `GET/PUT /questions/:id/` · `POST /questions/bulk-delete/` · `POST /questions/import/` · `GET /teacher/dashboard/` · `GET/POST /teacher/exams/` · `GET/PUT/DELETE /teacher/exams/:id/` · `GET /teacher/exams/:id/report/` · `GET /teacher/students/:id/` · `GET /teacher/doubts/` · `POST /teacher/doubts/:id/resolve/` · `GET/POST /teacher/videos/` · `PUT/DELETE /teacher/videos/:id/` |
| Notices | `GET/POST /notices/` · `DELETE /notices/:id/` |
| Admin | `GET /admin/dashboard/` · `GET/POST /admin/users/` · `PATCH /admin/users/:id/` · `POST /admin/users/:id/reset-password/` · `GET/POST /admin/batches/` · `PATCH/DELETE /admin/batches/:id/` · `PUT /admin/batches/:id/enrollment/` · `POST /admin/syllabus/` · `GET /admin/reports/` · `GET /admin/moderation/` · `POST /admin/moderation/:messageId/` · `GET/PUT /admin/settings/` · `POST /admin/settings/reset/` |

**Rules the mock enforces that the server must enforce too.** They live in `lib/mock/*.ts`; the frontend only mirrors them:

- The exam room never receives the correct answer or explanation before submission (`toExamQuestion()` strips them).
- Live exams allow one attempt; scoring, negative marking and rank are computed on the server.
- Chat is closed for a batch while its live exam runs, and muted users cannot post.
- Teachers can send notices and edit exams only for their own batches; only admins reach `/admin/*` endpoints.
- Syllabus parts and batches cannot be deleted while questions, exams or students use them.

### 3. Things still to do on the frontend

- **Route protection on the server.** Role checks run in the browser (`components/layout/require-role.tsx`). Once Django sets an auth cookie, add a `proxy.ts` that redirects before the page loads.
- **Real-time chat.** `components/chat/use-chat-room.ts` polls every few seconds. Replace the polling inside that hook with a WebSocket (Django Channels); nothing else needs to change.
- **Image uploads** (question images, profile photos, chat images) are kept as data URLs in mock mode. Switch them to file uploads (multipart or pre-signed URLs) and store the returned URL.
- **Public pages read `config/site.ts` at build time.** Admin → Site settings saves through the API, but the home page will reflect it only after `lib/server/public-content.ts` reads `GET /site/public/` (already wired) and its cache is revalidated, e.g. with `revalidateTag` from a webhook after saving.

## Deploying

The site is a standard Next.js app; Vercel needs no extra settings. Set the environment variables above in the Vercel project (mock mode needs none), and every push to `main` redeploys.
