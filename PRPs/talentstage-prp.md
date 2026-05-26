# PRP: TalentStage

> Implementation blueprint for parallel agent execution — DevFusion 2.0 hackathon.

---

## METADATA

| Field | Value |
|-------|-------|
| **Product** | TalentStage |
| **Type** | Two-sided AI marketplace (SaaS) |
| **Version** | 1.0 |
| **Created** | 2026-05-26 |
| **Complexity** | High (13 modules, AI integration, payments, realtime) |
| **Source** | `INITIAL.md` (derived from `TalentStage_Solution.md`) |
| **Time budget** | 48 hours (MVP gate at hour 30) |

---

## PRODUCT OVERVIEW

**Description:** AI-powered two-sided freelancer marketplace. Clients post projects → AI scopes, suggests budget, matches top-5 freelancers, scores proposals. Freelancers build verified portfolios with AI-graded skill tests and AI review. Indian-first (Razorpay sandbox, INR).

**Value Proposition:** Reduce hiring time from 14 days to 14 minutes by replacing human filtering/scoring with Claude.

**MVP Scope (Hour 0–30):**
- [ ] Supabase Auth (email + Google OAuth) + role chooser
- [ ] Freelancer profile + portfolio CRUD with media uploads
- [ ] Project posting + browse + filter
- [ ] Proposal submission with AI Evaluator scoring on submit
- [ ] Smart Match AI (top-5 freelancers per project)
- [ ] Contract + milestone state machine with sandbox Razorpay payout
- [ ] Two-sided reviews after contract completion
- [ ] Seed data: 10 freelancers, 5 projects, sample portfolios

**Stretch (Hour 30–48):**
- [ ] Skill Verifier (Claude generates + grades tests)
- [ ] Portfolio Reviewer AI
- [ ] Project Scoping Assistant
- [ ] Community feed + weekly challenges
- [ ] Mentorship marketplace
- [ ] Pro subscription (₹499/mo sandbox)
- [ ] Realtime chat (Supabase Realtime)

---

## TECH STACK

| Layer | Technology | Skill Reference |
|-------|------------|-----------------|
| Full-stack | Next.js 14 (App Router) + TypeScript strict | skills/frontend-patterns/, skills/api-design/ |
| Database | Supabase (PostgreSQL + RLS) | (Supabase patterns — apply rules/common/security.md) |
| Auth | Supabase Auth (email + Google OAuth) | rules/common/security.md |
| UI | Tailwind CSS + shadcn/ui + Lucide + Recharts | skills/frontend-patterns/ |
| Client state | Zustand | skills/frontend-patterns/ |
| Server state | TanStack Query (React Query) | skills/frontend-patterns/ |
| Validation | Zod (shared client + server) | rules/typescript/coding-style.md |
| AI | Anthropic Claude (Haiku + Sonnet 4.6) | (custom — see `src/lib/ai/`) |
| Storage | Supabase Storage (auto-resize images) | rules/common/security.md |
| Realtime | Supabase Realtime | (custom — channels per scope) |
| Payments | Razorpay Test Mode | rules/common/security.md (webhook signing) |
| Testing | Vitest + React Testing Library + Playwright | skills/e2e-testing/, skills/tdd-workflow/ |
| Deployment | Vercel + Supabase Cloud | (custom — single-platform deploy) |

> **Important:** the stack here is **NOT** the FastAPI/Python default from the template. TalentStage is Next.js + Supabase + Claude. Disregard `skills/BACKEND.md` (FastAPI) and Python rules — use `skills/api-design/`, `skills/frontend-patterns/`, `skills/security-review/`, and `rules/typescript/`.

---

## DATABASE MODELS (Supabase / PostgreSQL)

All tables get **Row Level Security ON** with explicit policies. Use Supabase migrations (`supabase/migrations/`).

### users
- `id uuid PK` (matches `auth.users.id`)
- `email text unique`, `name text`, `avatar_url text`
- `role user_role` (enum: `freelancer`, `client`, `both`) nullable until chosen
- `verified boolean default false`
- `completeness_score int default 0`
- `created_at timestamptz default now()`

### freelancer_profiles
- `user_id uuid PK references users(id) on delete cascade`
- `bio text`, `hourly_rate numeric`, `availability availability_enum`
- `education jsonb`, `experience jsonb`
- `skills text[]`
- `updated_at timestamptz`

### portfolio_projects
- `id uuid PK`, `user_id uuid references users(id)`
- `title text`, `description text`, `tech_stack text[]`
- `category text`, `media_urls text[]`, `live_link text`
- `created_at timestamptz`

### skill_badges
- `id uuid PK`, `user_id uuid references users(id)`
- `skill text`, `score int`, `verified_at timestamptz`, `test_id uuid references skill_tests(id)`

### skill_tests
- `id uuid PK`, `user_id uuid`, `skill text`
- `questions jsonb`, `answers jsonb`, `score int`
- `status test_status_enum` (`in_progress`, `passed`, `failed`)
- `expires_at timestamptz`

### projects
- `id uuid PK`, `client_id uuid references users(id)`
- `title text`, `description text`
- `required_skills text[]`, `budget_min numeric`, `budget_max numeric`
- `deadline date`, `type project_type_enum` (`fixed`, `hourly`)
- `status project_status_enum` (`open`, `in_progress`, `completed`)
- `created_at timestamptz`

### proposals
- `id uuid PK`, `project_id uuid references projects(id)`, `freelancer_id uuid references users(id)`
- `bid_amount numeric`, `timeline_days int`, `cover_message text`
- `ai_score jsonb` (relevance/clarity/value/red_flags/highlight)
- `status proposal_status_enum` (`pending`, `accepted`, `rejected`, `withdrawn`)
- `created_at timestamptz`
- **Unique** `(project_id, freelancer_id)`

### contracts
- `id uuid PK`, `project_id uuid`, `freelancer_id uuid`, `client_id uuid`
- `agreed_amount numeric`, `status contract_status_enum` (`active`, `completed`, `cancelled`)
- `created_at timestamptz`

### milestones
- `id uuid PK`, `contract_id uuid references contracts(id)`
- `title text`, `amount numeric`, `due_date date`
- `status milestone_status_enum` (`pending`, `submitted`, `approved`, `paid`)
- `deliverable_urls text[]`
- `submitted_at timestamptz`, `approved_at timestamptz`, `paid_at timestamptz`

### transactions
- `id uuid PK`, `contract_id uuid`, `milestone_id uuid`
- `amount numeric`, `commission numeric`, `net_amount numeric`
- `type text` (`payout`, `subscription`, `refund`)
- `razorpay_order_id text`, `razorpay_payment_id text`
- `created_at timestamptz`

### reviews
- `id uuid PK`, `contract_id uuid references contracts(id)`
- `reviewer_id uuid`, `reviewee_id uuid`
- `rating int check (rating between 1 and 5)`, `comment text`
- `created_at timestamptz`
- **Unique** `(contract_id, reviewer_id)`

### messages
- `id uuid PK`, `sender_id uuid`, `receiver_id uuid`, `project_id uuid`
- `content text`, `created_at timestamptz`

### posts (community)
- `id uuid PK`, `user_id uuid`, `content text`, `media_urls text[]`
- `likes_count int default 0`, `created_at timestamptz`

### challenges
- `id uuid PK`, `title text`, `description text`, `week_of date`
- `top_submission_id uuid nullable`

### mentorships
- `id uuid PK`, `mentor_id uuid`, `mentee_id uuid`
- `price numeric`, `status text`, `scheduled_at timestamptz`

### subscriptions
- `id uuid PK`, `user_id uuid`, `plan plan_enum` (`free`, `pro`)
- `active_until timestamptz`, `created_at timestamptz`

**Indexes:** `projects(status)`, `proposals(project_id)`, `proposals(freelancer_id)`, `messages(project_id, created_at)`, `portfolio_projects(user_id)`, `transactions(contract_id)`.

---

## MODULES

### Module 1: Authentication & User System
**Agents:** database-agent → backend-agent → frontend-agent

**API (Next.js route handlers):**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/auth/callback` | Supabase OAuth callback |
| POST | `/api/auth/role` | Set role after signup |
| GET | `/api/auth/me` | Current user + profile |
| PUT | `/api/auth/me` | Update profile |
| POST | `/api/auth/verify-identity` | Mock identity verification (5s) |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/login` | LoginPage | EmailPasswordForm, GoogleButton |
| `/signup` | SignupPage | SignupForm, GoogleButton |
| `/onboarding/role` | RoleChooser | RoleCard (freelancer/client/both) |
| `/onboarding/verify` | IdentityVerify | UploadID, LinkedInPaste, PendingState |
| `/profile` | ProfilePage | ProfileForm, CompletenessMeter |

---

### Module 2: Freelancer Profile + Portfolio
**Agents:** database-agent → backend-agent + frontend-agent (parallel)

**API:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/freelancers/[id]` | Public freelancer profile |
| PUT | `/api/freelancers/me` | Update own profile |
| GET | `/api/freelancers/me/completeness` | Recompute completeness score |
| POST | `/api/portfolio` | Create portfolio project |
| PUT | `/api/portfolio/[id]` | Update portfolio project |
| DELETE | `/api/portfolio/[id]` | Delete portfolio project |
| POST | `/api/uploads/portfolio` | Signed Supabase Storage URL |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/onboarding/profile` | OnboardingWizard | MultiStep, SkillChips, BioEditor, EducationForm |
| `/freelancers/[id]` | PublicProfile | ProfileHeader, PortfolioGrid, ReviewsWidget, BadgesRow |
| `/dashboard/portfolio` | PortfolioManager | PortfolioCard, AddProjectModal, UploadDropzone |

---

### Module 3: Skill Verification (AI) [STRETCH]
**Agents:** backend-agent + ai-agent + frontend-agent

**API:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/skills/test/start` | Claude generates 10-question test for skill |
| POST | `/api/skills/test/submit` | Claude grades practical answers |
| GET | `/api/skills/badges/[userId]` | List user's badges |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/dashboard/skills` | SkillsPage | SkillCard, VerifyButton, BadgeRow, CooldownTimer |
| `/dashboard/skills/test/[id]` | TestTakingPage | QuestionRenderer, Timer, SubmitButton |

---

### Module 4: Projects (Client-Posted)
**Agents:** database-agent → backend-agent + frontend-agent + ai-agent

**API:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | Browse open projects (filter: skills, budget, type) |
| GET | `/api/projects/[id]` | Project detail |
| POST | `/api/projects` | Create project |
| PUT | `/api/projects/[id]` | Update project |
| POST | `/api/projects/scope` | Scoping Assistant (Claude → brief) [STRETCH] |
| POST | `/api/projects/[id]/suggest-budget` | AI budget suggestion |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/projects` | PublicBoard | ProjectCard, FilterBar, Pagination |
| `/projects/[id]` | ProjectDetail | BriefView, ProposeCTA, BudgetBadge |
| `/dashboard/projects/new` | PostProject | KnowItForm \| ScopingAssistantForm |
| `/dashboard/projects` | ClientProjects | ProjectListTable |

---

### Module 5: Proposals (with AI Scoring)
**Agents:** backend-agent + ai-agent + frontend-agent

**API:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/proposals` | Submit proposal (triggers AI eval) |
| GET | `/api/proposals/project/[id]` | All proposals (client only) |
| GET | `/api/proposals/me` | Freelancer's proposals |
| POST | `/api/proposals/draft/review` | Pre-submit AI improvement suggestions |
| POST | `/api/proposals/[id]/accept` | Accept → creates contract atomically |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/projects/[id]/propose` | ProposeModal | BidField, TimelineField, CoverEditor, AINudgePanel |
| `/dashboard/projects/[id]/proposals` | ProposalReview | SortableTable, ShortlistToggle, CompareView, AIScoreBadge |
| `/dashboard/proposals` | MyProposals | ProposalCard, StatusFilter |

---

### Module 6: Smart Match (AI)
**Agents:** ai-agent + backend-agent + frontend-agent

**API:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/match/project/[id]` | Run Smart Match (SQL pre-filter → Claude scores top 20) |
| GET | `/api/match/project/[id]/results` | Cached top-5 with reasoning |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/dashboard/projects/[id]/matches` | MatchesPage | MatchCard, WhyThisMatchPanel, InviteButton |

---

### Module 7: Portfolio Reviewer (AI) [STRETCH]
**Agents:** ai-agent + frontend-agent

**API:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/portfolio-review` | Run review for current user |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/dashboard/portfolio/review` | ReviewPage | RunButton, CategoryScores, ActionItemsList |

---

### Module 8: Contracts + Milestones + Payments
**Agents:** database-agent → backend-agent + frontend-agent

**API:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/contracts/[id]` | Contract detail (role-aware) |
| POST | `/api/milestones` | Create milestone |
| POST | `/api/milestones/[id]/submit` | Freelancer submits deliverable |
| POST | `/api/milestones/[id]/approve` | Client approves → triggers payout |
| POST | `/api/milestones/[id]/revise` | Request revision |
| POST | `/api/payments/razorpay/checkout` | Create sandbox order |
| POST | `/api/payments/razorpay/webhook` | Verify signature, advance state |

**State machine:** `pending → submitted → approved → paid` (no skips, no backwards).

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/dashboard/contracts` | ContractsList | ContractCard, StatusBadge |
| `/dashboard/contracts/[id]` | ContractDetail | MilestoneList, SubmitDeliverableModal, ApproveButton |
| `/dashboard/earnings` | EarningsTracker | RechartsBarChart, CommissionBreakdown, WithdrawButton |

---

### Module 9: Reviews & Ratings
**Agents:** backend-agent + frontend-agent

**API:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/reviews` | Submit review (only after contract completed) |
| GET | `/api/reviews/user/[id]` | Reviews for a user |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/dashboard/contracts/[id]/review` | ReviewForm | StarRating, CommentField |
| Embedded | ReviewsWidget on `/freelancers/[id]` | StarAverage, ReviewItem |

---

### Module 10: Messages (Realtime) [STRETCH]
**Agents:** backend-agent + frontend-agent

**API:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/messages/project/[id]` | History |
| POST | `/api/messages` | Send (insert + Supabase Realtime broadcast) |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/dashboard/messages` | Inbox | ConversationListItem |
| `/dashboard/messages/[projectId]` | ChatView | MessageList, MessageComposer, useRealtimeChannel |

---

### Module 11: Community [STRETCH]
**Agents:** backend-agent + frontend-agent

**API:** `/api/community/posts` (GET/POST), `/api/community/posts/[id]/like` (POST), `/api/community/challenges` (GET), `/api/community/mentorships` (GET/POST)

**Frontend Pages:**
| Route | Page |
|-------|------|
| `/community` | FeedPage |
| `/community/challenges` | ChallengesPage |
| `/community/mentors` | MentorDirectory + booking |

---

### Module 12: Subscriptions (Pro Plan) [STRETCH]
**Agents:** backend-agent + frontend-agent

**API:** `/api/subscriptions/upgrade`, `/api/subscriptions/me`, `/api/subscriptions/webhook`

**Frontend Pages:** `/pricing`, `/dashboard/billing`

---

### Module 13: Dashboards (Shared)
**Agents:** frontend-agent

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| `/dashboard` | DashboardRouter | role-aware redirect to freelancer/client view |
| `/dashboard/settings` | SettingsPage | NotificationToggles, AccountForm |

---

## AGENT MAPPING

| Agent | Role | Owns |
|-------|------|------|
| **database-agent** | Supabase migrations + RLS policies + seed data | `supabase/migrations/*.sql`, `supabase/seed.sql`, RLS for all 13+ tables |
| **backend-agent** | Next.js API route handlers + services + Razorpay/Supabase integration | `src/app/api/**/route.ts`, `src/lib/supabase/`, `src/lib/razorpay/`, `src/lib/auth/` |
| **ai-agent** (new) | Claude prompts + AI route handlers + caching | `src/lib/ai/client.ts`, `src/lib/ai/prompts/*`, `src/lib/ai/cache.ts`, `/api/match/*`, `/api/ai/*`, `/api/proposals/draft/*`, `/api/projects/scope`, `/api/skills/test/*` |
| **frontend-agent** | App Router pages, layouts, shadcn/ui components, hooks, Zustand stores | `src/app/(...)/**/page.tsx`, `src/components/`, `src/hooks/`, `src/stores/` |
| **devops-agent** | Vercel project config, Supabase project setup, env templates, GitHub Actions | `vercel.json`, `.env.example`, `.github/workflows/*`, `next.config.js` |
| **test-agent** | Vitest unit, RTL component, Playwright e2e | `__tests__/`, `e2e/`, coverage config |
| **review-agent** (security-reviewer + code-reviewer + typescript-reviewer) | RLS audit, secret scan, OWASP scan, type-safety review | reads all PRs/diffs |

**Note:** the template ships a `backend-agent.md` written for FastAPI/Python. For TalentStage, treat that agent as a *Next.js route-handler* agent — same role, different stack. Same for `frontend-agent.md` (it assumes React+Vite; we use Next.js App Router). Brief each agent explicitly with `CLAUDE.md` + this PRP.

---

## PHASE EXECUTION PLAN

### Phase 0: Scaffold (sequential, ~1h)
- devops-agent: `npx create-next-app@latest` with TS+Tailwind+App Router, shadcn init, Supabase CLI init, ESLint/Prettier, Vitest config
- devops-agent: `.env.example` with all required keys, Vercel project + Supabase project linked
- devops-agent: `package.json` scripts (`dev`, `build`, `lint`, `type-check`, `test`, `seed`)

**Gate 0:** `npm install && npm run build` exits 0 on empty app; `npx supabase status` succeeds.

---

### Phase 1: Foundation (parallel, ~3h)
- **database-agent**: All migrations + RLS policies (every table); enums; indexes; seed.sql with 10 freelancers + 5 projects + portfolios + sample proposals
- **backend-agent**: `src/lib/supabase/{client,server,admin}.ts`, `src/lib/auth/` helpers, `(app)` layout with session check, error handler wrapper, Zod schemas in `src/lib/validations/`
- **frontend-agent**: shadcn primitives installed (Button, Card, Dialog, Form, Input, Table, Tabs, Toast), root layout, app shell, theme provider, base navbar
- **ai-agent**: `src/lib/ai/client.ts` (Anthropic SDK wrapper with timeout/fallback/cache), prompt template skeletons in `src/lib/ai/prompts/`, structured-output Zod helpers

**Gate 1:**
- `npm run type-check` passes
- `npx supabase db reset` runs all migrations + seed without error
- `npm run lint` passes
- Local `npm run dev` boots; `/` and `/login` render

---

### Phase 2: MVP Modules (parallel pairs, ~12h)

Each pair = backend route handlers + frontend pages, executed in parallel:

- **Pair A — Auth & Profile** (Modules 1, 2)
  - backend-agent: `/api/auth/*`, `/api/freelancers/*`, `/api/portfolio/*`, `/api/uploads/portfolio`
  - frontend-agent: login/signup/onboarding/profile/portfolio pages

- **Pair B — Projects & Proposals** (Modules 4, 5)
  - backend-agent: `/api/projects/*`, `/api/proposals/*` (incl. accept-creates-contract transaction)
  - frontend-agent: project board, project detail, post-project flow, proposal modal, proposal review table

- **Pair C — Smart Match + Proposal Evaluator** (Modules 5 AI, 6)
  - ai-agent: `/api/match/project/[id]`, `/api/proposals/[id]` AI evaluation hook on submit, prompt templates
  - frontend-agent: matches page with reasoning panel

- **Pair D — Contracts + Milestones + Payments** (Module 8)
  - backend-agent: contract creation on accept, milestone state machine, Razorpay sandbox checkout + webhook verify
  - frontend-agent: contract detail page, milestone components, earnings tracker

- **Pair E — Reviews + Dashboards** (Modules 9, 13)
  - backend-agent: `/api/reviews`, dashboard data queries
  - frontend-agent: review form, embedded review widget, role-routed dashboard

**Gate 2 (MVP Gate — hour 30):**
- `npm run type-check && npm run lint` pass
- Manual smoke: signup → role pick → onboarding → profile + 2 portfolio items → post project → submit proposal → Smart Match shows top-5 → accept proposal → create+approve milestone → sandbox payout → leave review
- Vercel preview deployment succeeds
- Pre-recorded 90s fallback demo video drafted

---

### Phase 3: Stretch (parallel, ~10h, only if Gate 2 green)
- ai-agent: Skill Verifier (Module 3), Portfolio Reviewer (Module 7), Scoping Assistant (Module 4 AI)
- backend-agent + frontend-agent: Messages (Module 10), Community (Module 11), Subscriptions (Module 12)

**Gate 3:** type-check + lint + previously-working MVP flow still passes end-to-end. Cut anything that regresses MVP.

---

### Phase 4: Quality + Demo Prep (parallel, ~4h)
- **test-agent**: Vitest unit tests on critical utilities (state machine, commission calc, AI response parsing); RTL tests on proposal flow + onboarding; Playwright e2e covering the demo flow
- **review-agent**: RLS audit (every table has a policy, no recursive policies, service role never leaked); OWASP scan (Zod coverage, XSS in user content, Razorpay signature verification); TS strict check
- **devops-agent**: production env keys in Vercel, Razorpay test webhook pointing at preview URL, demo seed re-run on prod-like data
- All hands: polish empty states, loading skeletons, error toasts; record fallback demo video

**Final Validation:**
- `npm run type-check && npm run lint && npm run test`
- `npx playwright test e2e/demo-flow.spec.ts`
- Manual click-through of full demo script
- Vercel production deploy succeeds
- Fallback demo video saved + uploaded

---

## VALIDATION GATES

| Gate | Commands |
|------|----------|
| 0 | `npm install`, `npm run build`, `npx supabase status` |
| 1 | `npm run type-check`, `npm run lint`, `npx supabase db reset` |
| 2 (MVP) | `npm run type-check && npm run lint`, manual demo flow, Vercel preview deploy |
| 3 (stretch) | Gate 2 commands + stretch-feature smoke |
| Final | `npm run test`, `npx playwright test`, `vercel --prod`, fallback video saved |

---

## ENVIRONMENT VARIABLES

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...           # server-only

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

**Hard rule:** anything not safe in a browser MUST NOT start with `NEXT_PUBLIC_`.

---

## RISK REGISTER (from blueprint §9)

| Risk | Mitigation |
|------|-----------|
| Claude rate limits during demo | Pre-cache responses keyed by seed-data hashes; Haiku for high-volume calls; fallback messages on timeout |
| Live demo fails | Pre-record 90s walkthrough at hour 40; sticky-note credentials for judge handoff |
| Scope creep | Strict MVP gate at hour 30 — stretch never merges if MVP regresses |
| Empty UI on judge demo | Seed: 10 freelancers (varied skills/ratings), 5 projects, sample portfolios, 8+ proposals, 2 completed contracts with reviews |
| RLS gap leaks data | Mandatory RLS audit in Phase 4 review-agent pass — every table |
| Razorpay webhook signature mismatch | Local webhook testing via Razorpay CLI before merging |

---

## NEXT STEP

Execute with parallel agents:
```bash
/execute-prp PRPs/talentstage-prp.md
```
