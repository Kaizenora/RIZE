# RIZE

Counter QR review product for high-street shops, built with Next.js 14 (App Router), TypeScript, Tailwind CSS, GSAP, and Supabase.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Single Login (Owner & Super Admin)

- **Email**: `alex@rize.app`
- **Password**: `reviewzy123`

## Key Routes

- `/` — Marketing landing page with live video preview & filter routing demo
- `/r/demo-counter` — Mobile customer star rating, keyword chips, draft & copy flow
- `/r/demo-counter/feedback` — 1–3 star feedback form with tag-based auto-draft & confirmation sheet
- `/signin`, `/signup`, `/onboarding` — Centered auth & 4-step shop setup
- `/dashboard` (`/reviews`, `/feedback`, `/qr`, `/settings`, `/plan`) — Owner app
- `/admin` (`/businesses`, `/plans`, `/payments`, `/credits`, `/support`, `/ai`, `/settings`) — Super admin console

## Supabase & Live Environment

Copy `.env.example` to `.env.local` and add:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- Run `supabase/schema.sql` and `supabase/seed.sql` in your Supabase SQL Editor
- Optionally add `GEMINI_API_KEY` or `OPENAI_API_KEY` for live LLM review/reply drafts
