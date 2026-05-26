# CLAUDE.md - TalentStage Project Rules

> Project-specific rules for Claude Code. Read automatically every conversation.
> **Project:** TalentStage — AI-powered freelancer/client marketplace built for DevFusion 2.0.
> **Reference blueprint:** `TalentStage_Solution.md` (source of truth for scope & architecture).

---

## Project Overview

**Project Name:** TalentStage
**Description:** Two-sided AI-powered freelancer marketplace. AI handles matching, proposal scoring, portfolio review, skill verification, and project scoping. Indian-first (Razorpay, INR).
**Hackathon:** DevFusion 2.0 — 48-hour build window, MVP gate at hour 30.

**Tech Stack:**
- Frontend + Backend: **Next.js 14 (App Router) + TypeScript** — full-stack in one repo
- Database: **Supabase (PostgreSQL)** with Row Level Security
- Auth: **Supabase Auth** (email/password + Google OAuth)
- UI: **Tailwind CSS + shadcn/ui + Lucide icons + Recharts**
- AI: **Anthropic Claude API** (Haiku for speed, Sonnet for quality)
- Storage: **Supabase Storage**
- Realtime: **Supabase Realtime**
- Payments: **Razorpay Test Mode**
- Client state: **Zustand**
- Server state: **TanStack Query (React Query)**
- Validation: **Zod**
- Deployment: **Vercel**

---

## Project Structure

```
talentstage/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (marketing)/              # Public landing, pricing
│   │   ├── (auth)/                   # /login, /signup, /onboarding/*
│   │   ├── (app)/                    # Authenticated area
│   │   │   ├── dashboard/            # Role-routed dashboards
│   │   │   ├── projects/             # Project board + detail
│   │   │   ├── freelancers/[id]/     # Public freelancer profiles
│   │   │   ├── community/            # Feed, challenges, mentors
│   │   │   └── messages/             # Realtime chat
│   │   └── api/                      # Route handlers
│   │       ├── auth/
│   │       ├── freelancers/
│   │       ├── portfolio/
│   │       ├── projects/
│   │       ├── proposals/
│   │       ├── match/                # Smart Match AI
│   │       ├── ai/                   # Portfolio review, scoping, etc.
│   │       ├── skills/               # Skill verification tests
│   │       ├── contracts/
│   │       ├── milestones/
│   │       ├── payments/razorpay/
│   │       ├── reviews/
│   │       ├── messages/
│   │       ├── community/
│   │       └── subscriptions/
│   ├── components/
│   │   ├── ui/                       # shadcn/ui primitives (DO NOT edit by hand — use CLI)
│   │   ├── forms/
│   │   ├── portfolio/
│   │   ├── projects/
│   │   ├── proposals/
│   │   ├── dashboard/
│   │   └── shared/
│   ├── lib/
│   │   ├── supabase/                 # client.ts, server.ts, admin.ts (service role)
│   │   ├── ai/
│   │   │   ├── client.ts             # Anthropic SDK wrapper
│   │   │   ├── prompts/              # Centralized prompt templates
│   │   │   └── cache.ts              # Pre-cached demo responses
│   │   ├── razorpay/
│   │   ├── auth/                     # Server-side auth helpers
│   │   ├── validations/              # Zod schemas (shared client + server)
│   │   └── utils.ts
│   ├── hooks/                        # Custom React hooks
│   ├── stores/                       # Zustand stores
│   └── types/                        # Shared TS types
├── supabase/
│   ├── migrations/                   # SQL migrations
│   ├── seed.sql                      # Seed: 10 freelancers, 5 projects
│   └── functions/                    # Edge functions if needed
├── public/
├── scripts/                          # One-off scripts (seed, demo prep)
├── .claude/
│   └── commands/
├── skills/
├── agents/
├── PRPs/
├── INITIAL.md
├── CLAUDE.md                         # This file
├── TalentStage_Solution.md           # Source blueprint
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json                     # strict mode ON
└── package.json
```

---

## Code Standards

### TypeScript (everywhere)

```typescript
// ALWAYS define explicit interfaces for props, API I/O, and DB rows
interface ProposalCardProps {
  proposal: Proposal;
  onAccept: (id: string) => void;
}

// NO `any` — use `unknown` and narrow, or define a proper type
// If you genuinely need an escape hatch, use `unknown` + Zod parse

// ALWAYS validate API input with Zod
const createProposalSchema = z.object({
  projectId: z.string().uuid(),
  bidAmount: z.number().positive(),
  timelineDays: z.number().int().positive(),
  coverMessage: z.string().min(50).max(2000),
});

// Use discriminated unions for state machines (milestone status, proposal status)
type MilestoneStatus =
  | { kind: 'pending' }
  | { kind: 'submitted'; deliverableUrls: string[]; submittedAt: Date }
  | { kind: 'approved'; approvedAt: Date }
  | { kind: 'paid'; transactionId: string; paidAt: Date };
```

### React Components

```typescript
// Server components by default; mark client components explicitly
'use client';

// Co-locate types with the component file
// Prefer composition over prop drilling; use shadcn/ui primitives
// Forms: react-hook-form + Zod resolver

// Mutations: TanStack Query useMutation, NOT raw fetch in components
const acceptProposal = useMutation({
  mutationFn: (id: string) => api.proposals.accept(id),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['proposals'] }),
});
```

### API Route Handlers (App Router)

```typescript
// src/app/api/proposals/route.ts
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSupabase } from '@/lib/supabase/server';
import { evaluateProposal } from '@/lib/ai/prompts/proposal-evaluator';

export async function POST(req: Request) {
  const supabase = getServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = createProposalSchema.parse(await req.json());

  // ... business logic, RLS does row authorization automatically
  return NextResponse.json({ proposal }, { status: 201 });
}
```

### Supabase Access

```typescript
// THREE clients — use the right one:
// 1. Browser client    → src/lib/supabase/client.ts   (anon key, RLS enforced)
// 2. Server component  → src/lib/supabase/server.ts   (cookies-based, anon key, RLS enforced)
// 3. Admin/service     → src/lib/supabase/admin.ts    (service role, RLS BYPASSED — server-only)

// NEVER import admin client in a client component
// NEVER pass the service role key through any NEXT_PUBLIC_* env var
```

### Claude API

```typescript
// All Claude calls go through src/lib/ai/client.ts
// Prompts live in src/lib/ai/prompts/ — one file per feature
// Model selection per call (haiku vs sonnet) — never hardcode in route handlers

import { runClaude } from '@/lib/ai/client';
import { proposalEvaluatorPrompt } from '@/lib/ai/prompts/proposal-evaluator';

const result = await runClaude({
  model: 'haiku',           // Haiku for high-volume scoring
  prompt: proposalEvaluatorPrompt({ proposal, project }),
  schema: proposalScoreSchema,   // Zod schema for structured output
  cacheKey: `eval:${proposal.id}`,
  timeoutMs: 15000,
  fallback: { relevance_score: 5, clarity_score: 5, value_score: 5, red_flags: [], highlight: '' },
});
```

---

## Forbidden Patterns

### Universal
- ❌ `any` type — use `unknown` + Zod narrowing
- ❌ `console.log` left in committed code (warnings only in dev)
- ❌ Hardcoded secrets — all secrets via `process.env.*`, never in client code
- ❌ Inline styles — Tailwind classes only
- ❌ Direct `fetch` calls in components — use TanStack Query
- ❌ Skipping Zod validation on API route input
- ❌ Mixing `'use client'` and server-only imports in the same file

### Supabase
- ❌ Importing the admin/service-role client anywhere under `src/app/(...)` client components
- ❌ Disabling RLS on a table without an explicit comment explaining why
- ❌ Using `select('*')` on user-facing queries — be explicit about columns
- ❌ Exposing internal IDs in URLs when slugs/handles are better

### Claude / AI
- ❌ Calling Claude from a client component — always proxy through `/api/*`
- ❌ Hardcoded prompts inside route handlers — must live in `src/lib/ai/prompts/`
- ❌ Unbounded user input forwarded directly into a prompt (sanitize length + escape)
- ❌ Claude calls without a timeout or fallback response
- ❌ Using Sonnet for high-volume calls where Haiku suffices

### Razorpay
- ❌ Trusting client-reported payment status — always verify via webhook signature
- ❌ Releasing milestone payout without server-side state machine check

---

## Module-Specific Rules

### Authentication
- All authenticated routes are inside the `(app)` route group with a layout that checks Supabase session and redirects to `/login` if absent
- Role-aware redirects from `/dashboard` based on `users.role`
- After signup, force `/onboarding/role` if `role IS NULL`

### Freelancer Profile + Portfolio
- Every portfolio media upload must go through Supabase Storage signed URLs — never proxy bytes through Next.js API
- Auto-resize images on upload (use Supabase Storage transformations)
- Skills must come from the curated taxonomy in `src/lib/skill-taxonomy.ts` — no free-text skills

### Projects + Proposals
- A freelancer can submit at most ONE proposal per project (DB unique constraint)
- Once a proposal is accepted, all other proposals on that project flip to `rejected` atomically (use a Supabase function or transactional API route)
- AI score is computed on submit and stored — do NOT re-evaluate on every page load

### Smart Match
- Two-stage flow is mandatory: SQL pre-filter (top 20 by skill overlap + rating) → Claude scores those 20 → return top 5
- Cache results per `(project_id, projects.updated_at)` — bust cache on project edit
- Surface "Why this match" reasoning string in UI — never hide the AI's rationale

### Contracts + Milestones + Payments
- Milestone state machine: `pending → submitted → approved → paid` — no skips, no backwards transitions
- All payment-changing state transitions happen server-side after Razorpay webhook signature verify
- Always store `commission` and `net_amount` at transaction time — never recompute on display (commission rate may change)

### Reviews
- Only allowed after `contracts.status = 'completed'`
- One review per `(contract_id, reviewer_id)` — enforced by DB unique constraint

### Community (stretch)
- Sanitize all user posts with DOMPurify on server side before persisting
- Realtime broadcasts go through Supabase Realtime channels named `community:posts`

---

## API Conventions

- All endpoints under `/api/*` (Next.js App Router route handlers)
- RESTful resource naming — plural nouns: `/api/projects`, `/api/proposals`
- HTTP status codes:
  - `200` OK — successful read/update
  - `201` Created — successful create
  - `204` No Content — successful delete
  - `400` Bad Request — Zod validation failed
  - `401` Unauthorized — no session
  - `403` Forbidden — RLS blocked or role mismatch
  - `404` Not Found — resource missing
  - `409` Conflict — duplicate / state machine violation
  - `429` Too Many Requests — rate limited
  - `500` Internal Server Error — unhandled, log to console
- All error responses follow shape: `{ error: string, code?: string, details?: unknown }`

---

## Authentication & Authorization

### Supabase Auth
- Email/password with email verification enabled
- Google OAuth (configure callback at `/api/auth/callback`)
- Session stored in HTTP-only cookies (Supabase SSR helpers)
- Server components check session via `getServerSupabase().auth.getUser()`

### Roles
- `users.role`: `'freelancer'`, `'client'`, or `'both'`
- Role check happens in layouts AND in API route handlers — never trust the client
- `'both'` users see a role toggle in the navbar

### RLS Policies (every table needs them)
- `users`: anyone authenticated can read public columns; only owner can update
- `freelancer_profiles`: public read on `is_verified = true` profiles; owner write
- `portfolio_projects`: public read; owner write
- `projects`: public read where `status = 'open'`; client owner read all; client owner write
- `proposals`: read by project owner OR proposal author; write by author only
- `contracts`, `milestones`, `transactions`: read by `client_id` OR `freelancer_id` only
- `messages`: read by sender or receiver only
- `reviews`: public read; owner write

---

## Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...           # server-only — NEVER prefix with NEXT_PUBLIC_

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL_HAIKU=claude-haiku-4-5-20251001
ANTHROPIC_MODEL_SONNET=claude-sonnet-4-6

# Razorpay (Test Mode)
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

**Rule:** anything not safe to ship to the browser must NOT start with `NEXT_PUBLIC_`.

---

## Development Commands

```bash
# Install
npm install

# Dev server (Next.js)
npm run dev

# Supabase (local development)
npx supabase start
npx supabase db reset           # rerun migrations + seed
npx supabase migration new <name>

# Type check
npm run type-check              # tsc --noEmit

# Lint
npm run lint                    # next lint

# Format
npm run format                  # prettier --write

# Build
npm run build                   # production build

# Seed demo data
npm run seed                    # node scripts/seed.ts

# Deploy
vercel --prod                   # or push to main → Vercel auto-deploy
```

---

## Commit Message Format

```
feat(auth): add Google OAuth callback
feat(match): smart match top-5 endpoint
fix(proposals): prevent duplicate submission race
refactor(ai): centralize prompt templates
test(milestones): cover state machine edges
docs: update INITIAL.md with stretch goals
chore(deps): bump shadcn/ui
```

Scope is the module name (`auth`, `portfolio`, `projects`, `proposals`, `match`, `ai`, `contracts`, `milestones`, `payments`, `reviews`, `messages`, `community`, `subscriptions`, `dashboard`, `db`).

---

## AI Cost & Reliability Rules

- **Haiku for:** Smart Match scoring, proposal evaluation, budget suggestion, simple classification
- **Sonnet for:** Portfolio review (deep critique), skill test generation, skill test grading, scoping assistant
- **Pre-cache** common responses keyed by input hash for the demo (Smart Match for seeded projects, proposal eval for seeded proposals) — fallback path if rate-limited
- **Timeout** every Claude call (default 15s, 30s for Sonnet long tasks)
- **Fallback** every Claude call with a sane default (e.g., neutral scores, "AI temporarily unavailable" UI state)
- **Structured output** via Zod-validated JSON — never parse free text into business logic
- **Rate limit** AI endpoints per user (in-memory or Upstash) to avoid runaway costs

---

## Hackathon-Specific Rules

- **MVP gate at hour 30** — anything not in the MVP list waits until MVP demos cleanly end-to-end
- **Seed data first** — never demo on empty state; seed 10 freelancers + 5 projects + sample portfolios before showing anyone
- **Pre-record 90s fallback demo video** at hour 40 — assume the live demo will fail in some way
- **Mocked vs real** — when something is mocked (identity verification, escrow holding), make it obvious in code (`// MOCK:` comments) and consistent in UI (toast: "Mocked for demo")
- **Test account credentials** documented in `README.md` for judges
- **Never break working features** — if a stretch feature can't ship cleanly, cut it; do not regress MVP

---

## Skills Reference

| Task | Skill to Read |
|------|---------------|
| Frontend patterns, RSC, TanStack Query | skills/frontend-patterns/ |
| API design (route handlers, REST) | skills/api-design/ |
| Code review checklist | skills/coding-standards/ |
| Security review (OWASP, RLS) | skills/security-review/ |
| E2E testing patterns | skills/e2e-testing/ |
| TDD workflow | skills/tdd-workflow/ |
| Continuous learning / pattern extraction | skills/continuous-learning-v2/ |

(Note: this project does NOT use the mobile skills like Flutter, SwiftUI, Compose, or the Python backend skills — TalentStage is a Next.js web app with Supabase as backend.)

---

## Agent Coordination

For complex tasks, the ORCHESTRATOR coordinates:
- DATABASE-AGENT → Supabase migrations + RLS policies
- BACKEND-AGENT → Next.js route handlers + services
- FRONTEND-AGENT → App Router pages + shadcn/ui components
- AI-AGENT → Claude prompts, AI route handlers, caching
- DEVOPS-AGENT → Vercel deployment + env config
- REVIEW-AGENT → Security audit (RLS, secrets, OWASP, Zod coverage)

Read agent definitions in `/agents/` folder. When delegating, give each agent the relevant section of `INITIAL.md` plus this file.
