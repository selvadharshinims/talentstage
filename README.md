# TalentStage

> AI-powered freelance marketplace built for DevFusion 2.0. Next.js 14 + Supabase + Claude.

Hire freelancers in minutes, not days. AI handles matching, proposal scoring, and skill verification.

---

## Quick start

```bash
# 1. Install
npm install

# 2. Fill in env vars
cp .env.example .env.local
# Edit .env.local with your Supabase, Anthropic, and Razorpay test keys.

# 3. Start Supabase locally (optional — for offline dev)
npx supabase start
npx supabase db reset            # runs migrations
npm run seed                     # populates demo data

# 4. Run the dev server
npm run dev
```

Open <http://localhost:3000>.

---

## Demo accounts (after seeding)

Password for all: `TalentStage123!`

- **Freelancer:** `priya.dev@example.com` — has portfolio + skills
- **Client:** `meera.founder@example.com` — has 2 open projects

---

## Demo flow (3 minutes)

1. Sign in as `meera.founder@example.com`
2. Click a project → **Run Smart Match** → Claude ranks top 5 freelancers
3. View the same project's **Proposals** tab (a real freelancer would have submitted one)
4. Accept a proposal → contract is created automatically
5. (As freelancer) Submit a milestone deliverable
6. (As client) Approve & pay → sandbox payout fires with 10% commission breakdown
7. (Both) Leave a review

---

## Stack

| Layer | Choice |
|---|---|
| Full-stack | Next.js 14 App Router + TypeScript strict |
| Database | Supabase (PostgreSQL + RLS on every table) |
| Auth | Supabase Auth (email + Google OAuth) |
| AI | Anthropic Claude — Haiku (matching, scoring), Sonnet (portfolio review, skill tests) |
| UI | Tailwind + shadcn/ui + Lucide + Recharts |
| State | Zustand + TanStack Query |
| Storage | Supabase Storage |
| Payments | Razorpay Test Mode |
| Deployment | Vercel |

---

## Project structure

```
src/
├── app/                          # App Router pages + route handlers
│   ├── (auth)/                   # /login, /signup, /onboarding/*
│   ├── (app)/                    # Authenticated pages (RLS-enforced)
│   ├── api/                      # /api/auth, /api/projects, /api/match, ...
│   ├── projects/                 # Public project board + detail
│   └── freelancers/[id]/         # Public freelancer profiles
├── components/                   # React components
├── lib/
│   ├── supabase/{client,server,admin,middleware}.ts
│   ├── auth/{session,api-guard}.ts
│   ├── ai/{client,prompts/*}.ts  # Claude wrapper + prompt templates
│   ├── razorpay/client.ts
│   └── validations/*.ts          # Zod schemas
├── stores/                       # Zustand stores
└── types/database.ts             # Hand-typed DB rows
supabase/migrations/              # SQL migrations (schema, RLS, RPCs)
scripts/seed.ts                   # Demo data seeder
```

---

## What's mocked vs real

| Feature | State |
|---------|-------|
| Auth | **Real** — Supabase Auth |
| Project posting + proposals | **Real** |
| AI Smart Match | **Real** — calls Claude Haiku |
| AI Proposal Evaluator | **Real** — calls Claude Haiku on every submission |
| AI Proposal Draft Review | **Real** |
| AI Project Scoping | **Real** — calls Claude Sonnet |
| AI Budget Suggestion | **Real** |
| Milestone state machine | **Real** — enforced server-side |
| Razorpay payout | **Sandbox** — simulated in `/api/milestones/[id]/approve`; webhook + checkout-order flow also implemented |
| Identity verification | **MOCK** — 5s simulated review (`/api/auth/verify-identity`) |
| Skill tests | **Stretch** — generator + grader prompts ready, UI not wired in MVP |
| Portfolio Reviewer | **Stretch** — prompt ready, UI not wired in MVP |
| Realtime chat | **Stretch** — Supabase Realtime configured, UI not wired in MVP |
| Community feed | **Stretch** — schema ready, UI not wired in MVP |
| Pro subscription | **Stretch** — schema ready, UI not wired in MVP |

---

## Validation

```bash
npm run type-check
npm run lint
npm run test             # vitest unit
npm run test:e2e         # playwright
```

---

## Deployment

- Push to GitHub → Vercel auto-deploys on each PR.
- Set env vars in Vercel project settings (everything in `.env.example`).
- Supabase: create a project at supabase.com; run migrations via `npx supabase db push --linked`.
- Razorpay webhook: point at `https://<your-vercel>.vercel.app/api/payments/razorpay/webhook`.

---

## Hackathon notes

- MVP gate at hour 30 — stretch features only ship if MVP demo flow stays green.
- Pre-cache Claude responses for seed-data inputs to dodge rate limits during demo (`ai_cache` table).
- Have a 90s fallback demo video ready by hour 40.
