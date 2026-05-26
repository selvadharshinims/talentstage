# INITIAL.md - TalentStage Product Definition

> AI-powered two-sided marketplace that connects freelancers with clients — using AI at every friction point (matching, evaluation, verification, scoping) to reduce hiring time from days to minutes.

> **Source:** Derived from `TalentStage_Solution.md` (DevFusion 2.0 hackathon blueprint).

---

## PRODUCT

### Name
TalentStage

### Description
A two-sided AI-powered marketplace connecting freelancers (creators) with clients. Most freelance platforms are search engines with a payment layer on top — TalentStage is an *intelligence layer* where AI does the filtering, scoring, and quality-checking. Built for the Indian-first market with Razorpay payments and INR-native pricing.

### Target User
- **Freelancers / Creators**: developers, designers, writers, video editors who need a portfolio, verified skills, and steady client flow
- **Clients**: founders, agencies, SMBs (especially Indian) who need vetted freelancers fast and can't afford to misfire on hires

### Type
- [x] SaaS (Software as a Service)
- [x] Two-sided marketplace
- [x] AI-augmented

---

## TECH STACK

### Backend
- [x] **Next.js 14 API Routes** (App Router) — no separate backend server
- Edge runtime where possible; Node runtime for Claude calls and Supabase admin ops

### Frontend
- [x] **Next.js 14 + TypeScript** (App Router, RSC)
- [x] **Zustand** (client state) + **TanStack Query / React Query** (server state)

### Database
- [x] **Supabase (PostgreSQL)** — managed, free tier, includes Row Level Security

### Authentication
- [x] **Supabase Auth** — email/password + Google OAuth + role chooser (freelancer / client / both)
- [x] Identity verification: student ID upload OR LinkedIn URL (mock approval for hackathon)

### UI Framework
- [x] **Tailwind CSS + shadcn/ui + Lucide icons**
- [x] **Recharts** for dashboards/earnings

### Payments
- [x] **Razorpay Test Mode** (primary) — milestone escrow simulation, INR-native
- [ ] Stripe (post-hackathon migration path)

### AI
- [x] **Anthropic Claude API** — Haiku for speed (matching, simple scoring), Sonnet for quality (portfolio review, test generation/grading)

### File Storage
- [x] **Supabase Storage** — portfolio media, deliverables, avatars (auto-resize)

### Realtime
- [x] **Supabase Realtime** — chat, notifications, community feed updates

### Deployment
- [x] **Vercel** — one-click from GitHub, preview deployments per PR

---

## MODULES

### Module 1: Authentication & User System (Required)

**Description:** Single signup flow with role chooser; Supabase-managed auth; identity verification UI; profile completeness score.

**Models:**
- `users`: id, email, name, avatar_url, role ENUM('freelancer','client','both'), verified BOOLEAN, completeness_score INT, created_at

**API Endpoints:**
- `POST /api/auth/callback` — Supabase OAuth callback handler
- `POST /api/auth/role` — Set role after signup
- `GET  /api/auth/me` — Current user profile
- `PUT  /api/auth/me` — Update profile
- `POST /api/auth/verify-identity` — Submit student ID / LinkedIn (mock approval after 5s)

**Frontend Pages:**
- `/login` — Email + Google OAuth
- `/signup` — Email + Google OAuth
- `/onboarding/role` — Role chooser
- `/onboarding/verify` — Identity verification UI
- `/profile` — Current user profile

---

### Module 2: Freelancer Profile + Portfolio

**Description:** Multi-step onboarding wizard with live completeness score; portfolio CRUD with image upload; skill chips from curated taxonomy.

**Models:**
- `freelancer_profiles`: user_id PK, bio, hourly_rate, availability ENUM, education JSONB, experience JSONB, skills TEXT[]
- `portfolio_projects`: id, user_id, title, description, tech_stack TEXT[], category, media_urls TEXT[], live_link, created_at

**API Endpoints:**
- `GET    /api/freelancers/[id]` — Public profile
- `PUT    /api/freelancers/me` — Update profile
- `GET    /api/freelancers/me/completeness` — Live completeness score (0–100)
- `POST   /api/portfolio` — Create project
- `PUT    /api/portfolio/[id]` — Update project
- `DELETE /api/portfolio/[id]` — Delete project
- `POST   /api/uploads/portfolio` — Signed Supabase Storage URL

**Frontend Pages:**
- `/onboarding/profile` — Multi-step wizard
- `/freelancers/[id]` — Public freelancer profile
- `/dashboard/portfolio` — Manage portfolio projects

---

### Module 3: Skill Verification (AI)

**Description:** Freelancer requests a skill test → Claude generates 10 questions (8 MCQ + 2 short-answer) → AI grades → 70%+ mints a verified badge. 7-day cooldown on retries.

**Models:**
- `skill_badges`: id, user_id, skill, score, verified_at, test_id
- `skill_tests`: id, user_id, skill, questions JSONB, answers JSONB, score, status ENUM('in_progress','passed','failed'), expires_at

**API Endpoints:**
- `POST /api/skills/test/start` — Generate test for a skill (Claude)
- `POST /api/skills/test/submit` — Submit answers, AI grades practical questions
- `GET  /api/skills/badges/[userId]` — List badges

**Frontend Pages:**
- `/dashboard/skills` — Available skills + verify buttons + earned badges
- `/dashboard/skills/test/[id]` — Test taking UI

---

### Module 4: Projects (Client-Posted)

**Description:** Two posting paths — "I know what I want" (direct form) OR "I have a vague idea" (Scoping Assistant). AI suggests budget range from similar past projects.

**Models:**
- `projects`: id, client_id, title, description, required_skills TEXT[], budget_min, budget_max, deadline, type ENUM('fixed','hourly'), status ENUM('open','in_progress','completed'), created_at

**API Endpoints:**
- `GET  /api/projects` — Browse open projects (filter by skills/budget/type)
- `GET  /api/projects/[id]` — Project detail
- `POST /api/projects` — Create project
- `PUT  /api/projects/[id]` — Update
- `POST /api/projects/scope` — Project Scoping Assistant (Claude → structured brief)
- `POST /api/projects/[id]/suggest-budget` — AI budget suggestion

**Frontend Pages:**
- `/projects` — Public project board
- `/projects/[id]` — Project detail + proposal CTA
- `/dashboard/projects/new` — Posting flow (with scoping fork)
- `/dashboard/projects` — Client's projects list

---

### Module 5: Proposals (with AI Scoring)

**Description:** Freelancers submit bids; AI suggests proposal improvements *before* submission; client sees AI-scored shortlist with side-by-side compare.

**Models:**
- `proposals`: id, project_id, freelancer_id, bid_amount, timeline_days, cover_message, ai_score JSONB, status ENUM, created_at

**API Endpoints:**
- `POST /api/proposals` — Submit proposal (triggers AI evaluation)
- `GET  /api/proposals/project/[id]` — All proposals for a project (client only)
- `GET  /api/proposals/me` — Freelancer's submitted proposals
- `POST /api/proposals/draft/review` — Pre-submit AI improvement suggestions
- `POST /api/proposals/[id]/accept` — Client accepts → creates contract

**Frontend Pages:**
- `/projects/[id]/propose` — Proposal submission modal/page with AI nudges
- `/dashboard/projects/[id]/proposals` — Sortable proposal table with AI shortlist toggle
- `/dashboard/proposals` — Freelancer's proposals

---

### Module 6: Smart Match (AI)

**Description:** Given a project, return ranked top-5 freelancers with "why this match" reasoning. Two-stage: SQL pre-filter → Claude scores top 20 → return top 5.

**API Endpoints:**
- `POST /api/match/project/[id]` — Run Smart Match for a project
- `GET  /api/match/project/[id]/results` — Cached results

**Frontend Pages:**
- `/dashboard/projects/[id]/matches` — Top-5 matches with reasoning

---

### Module 7: Portfolio Reviewer (AI)

**Description:** Claude returns actionable critique of a freelancer's full portfolio (missing live links, weak metrics, case-study suggestions). Score 0–100 with category breakdown.

**API Endpoints:**
- `POST /api/ai/portfolio-review` — Run review for current user

**Frontend Pages:**
- `/dashboard/portfolio/review` — Run + view review results

---

### Module 8: Contracts + Milestones + Payments

**Description:** Accepted proposal → contract → milestones. Each milestone has escrow simulation (held in UI). Approve triggers sandbox Razorpay payout with animation. 10% platform commission shown transparently.

**Models:**
- `contracts`: id, project_id, freelancer_id, client_id, agreed_amount, status ENUM, created_at
- `milestones`: id, contract_id, title, amount, due_date, status ENUM('pending','submitted','approved','paid'), deliverable_urls TEXT[]
- `transactions`: id, contract_id, milestone_id, amount, commission, net_amount, type, created_at

**API Endpoints:**
- `GET  /api/contracts/[id]` — Contract detail
- `POST /api/milestones` — Create milestone
- `POST /api/milestones/[id]/submit` — Freelancer submits deliverable
- `POST /api/milestones/[id]/approve` — Client approves → triggers payout
- `POST /api/milestones/[id]/revise` — Request revision
- `POST /api/payments/razorpay/checkout` — Create sandbox order
- `POST /api/payments/razorpay/webhook` — Verify signature, update transaction

**Frontend Pages:**
- `/dashboard/contracts` — All contracts (role-aware view)
- `/dashboard/contracts/[id]` — Contract detail + milestone list
- `/dashboard/earnings` — Earnings tracker chart with commission breakdown

---

### Module 9: Reviews & Ratings

**Description:** Two-sided reviews after contract completion. Star rating + comment.

**Models:**
- `reviews`: id, contract_id, reviewer_id, reviewee_id, rating, comment, created_at

**API Endpoints:**
- `POST /api/reviews` — Submit review
- `GET  /api/reviews/user/[id]` — Reviews for a user

**Frontend Pages:**
- `/dashboard/contracts/[id]/review` — Leave review
- Public review widget on freelancer profile

---

### Module 10: Messages (Realtime)

**Description:** Project-scoped chat between client and freelancer using Supabase Realtime.

**Models:**
- `messages`: id, sender_id, receiver_id, project_id, content, created_at

**API Endpoints:**
- `GET  /api/messages/project/[id]` — Conversation history
- `POST /api/messages` — Send (also broadcast via Supabase Realtime)

**Frontend Pages:**
- `/dashboard/messages` — Inbox
- `/dashboard/messages/[projectId]` — Conversation view

---

### Module 11: Community (Stretch)

**Description:** Feed (posts/likes/comments), weekly challenges, mentorship marketplace.

**Models:**
- `posts`: id, user_id, content, media_urls, likes_count, created_at
- `challenges`: id, title, description, week_of, top_submission_id
- `mentorships`: id, mentor_id, mentee_id, price, status, scheduled_at

**API Endpoints:**
- `GET/POST /api/community/posts`
- `POST     /api/community/posts/[id]/like`
- `GET      /api/community/challenges`
- `GET/POST /api/community/mentorships`

**Frontend Pages:**
- `/community` — Feed
- `/community/challenges` — Weekly challenges
- `/community/mentors` — Mentor directory + booking

---

### Module 12: Subscriptions (Pro Plan)

**Description:** ₹499/mo sandbox checkout unlocks featured badge + boosted match visibility.

**Models:**
- `subscriptions`: id, user_id, plan ENUM('free','pro'), active_until, created_at

**API Endpoints:**
- `POST /api/subscriptions/upgrade` — Sandbox Razorpay checkout
- `GET  /api/subscriptions/me` — Current plan
- `POST /api/subscriptions/webhook` — Razorpay subscription events

**Frontend Pages:**
- `/pricing` — Plan comparison
- `/dashboard/billing` — Subscription management

---

### Module 13: Dashboards (Shared)

**Description:** Role-aware landing dashboard with stats, recent activity, and CTAs.

**Frontend Pages:**
- `/dashboard` — Role-routed (freelancer vs client)
- `/dashboard/settings` — Account settings, notifications

---

## MVP SCOPE (Hour 0–30 of Hackathon)

### Must Have (MVP)
- [x] Auth + role selection (Supabase)
- [x] Freelancer profile + portfolio CRUD
- [x] Post project + browse + filter
- [x] Submit proposal
- [x] **Smart Match AI** (top-5 ranked freelancers)
- [x] **Proposal Evaluator AI** (auto-score on submit)
- [x] Contract + milestone with sandbox Razorpay payout
- [x] Reviews after contract completion
- [x] Seed data: 10 freelancers, 5 projects, sample portfolios

### Nice to Have (Stretch — Hour 30–48)
- [ ] Skill Verifier with AI-graded tests
- [ ] Portfolio Reviewer
- [ ] Project Scoping Assistant
- [ ] Community feed
- [ ] Mentorship marketplace
- [ ] Pro subscription
- [ ] Real-time chat (Supabase Realtime)

**Tactic:** ship MVP by hour 30, layer stretch on top, never break working features.

---

## ACCEPTANCE CRITERIA

### Authentication
- [ ] User can sign up with email/password
- [ ] User can sign up with Google OAuth
- [ ] User picks role (freelancer / client / both) after signup
- [ ] Identity verification UI flow works (mock approval after 5s)
- [ ] Protected routes redirect unauthenticated users to `/login`
- [ ] Profile completeness score updates live as fields are filled

### Freelancer Profile + Portfolio
- [ ] Multi-step onboarding wizard with progress indicator
- [ ] Portfolio image upload to Supabase Storage works
- [ ] Skill chips autocomplete from curated taxonomy
- [ ] Public profile page loads at `/freelancers/[id]`

### Projects + Proposals
- [ ] Client can post a project (both "know what I want" + "vague idea" paths)
- [ ] AI Scoping Assistant returns structured brief
- [ ] AI suggests budget range
- [ ] Freelancer can submit proposal
- [ ] AI evaluates proposal on submit (relevance, clarity, value, red flags)
- [ ] Client sees AI-scored proposal table with shortlist toggle

### Smart Match
- [ ] SQL pre-filter narrows candidates by skill
- [ ] Claude returns ranked top-5 with reasoning
- [ ] Results cached per project (avoid re-running on every page load)

### Contracts + Payments
- [ ] Accepting proposal creates contract
- [ ] Milestones can be created, submitted, approved
- [ ] Approval triggers sandbox Razorpay payout with success animation
- [ ] 10% commission shown in transaction breakdown
- [ ] Earnings chart renders with Recharts

### Reviews
- [ ] Both parties can leave review after contract completion
- [ ] Average rating shows on public profile

### Quality
- [ ] TypeScript strict mode passes (no `any`)
- [ ] ESLint passes
- [ ] All API routes return proper status codes
- [ ] Supabase RLS policies enforce row-level access
- [ ] No secrets in client code (use `NEXT_PUBLIC_*` only for safe values)
- [ ] Vercel deployment succeeds

---

## SPECIAL REQUIREMENTS

### Security
- [x] Supabase Row Level Security on every table
- [x] Rate limiting on AI endpoints (Claude is expensive)
- [x] Razorpay webhook signature verification
- [x] OAuth state parameter for CSRF protection
- [x] Server-only Supabase service role key (never exposed to client)
- [x] Input validation with Zod on every API route
- [x] No `any` types in TypeScript
- [x] Sanitize user-generated content in feed/portfolio

### AI Cost & Reliability
- [x] Use Claude Haiku for high-volume / low-stakes calls (matching, simple scoring)
- [x] Use Claude Sonnet for high-stakes calls (portfolio review, test generation/grading)
- [x] Pre-cache common AI responses for demo to dodge rate limits
- [x] All Claude calls have timeout + fallback message
- [x] Prompt templates centralized in `src/lib/ai/prompts/`

### Integrations
- [x] Supabase (auth, DB, storage, realtime)
- [x] Anthropic Claude API
- [x] Razorpay Test Mode
- [ ] Email service (post-MVP — Supabase Auth handles transactional)

### Performance
- [x] Use RSC + streaming for project board and dashboard
- [x] Edge runtime for read-only API routes
- [x] Image optimization via `next/image`
- [x] TanStack Query for client-side caching

---

## DEMO STRATEGY (3-Minute Pitch)

1. **Hook (20s):** "Hiring a freelancer takes 14 days on average. We do it in 14 minutes."
2. **Client journey (40s):** Vague idea → Scoping Assistant generates brief → Post → AI matches top 5 → AI scores proposals → Hire
3. **Freelancer journey (40s):** Build profile → AI reviewer suggests fixes → Take skill test → Earn verified badge → Submit proposal with AI nudges
4. **Wow moment (30s):** Side-by-side: traditional flow vs TalentStage flow with timer
5. **Tech + scale (20s):** Stack, what's mocked vs real
6. **Close (10s):** "AI doesn't replace freelancers — it removes everything else."

---

## AGENTS

> These agents will build the product in parallel:

| Agent | Role | Works On |
|-------|------|----------|
| DATABASE-AGENT | Supabase schema, RLS policies, migrations | All tables |
| BACKEND-AGENT | Next.js API routes, services, integrations | All `/api/*` |
| FRONTEND-AGENT | App Router pages, components, hooks | All UI |
| AI-AGENT | Claude prompts, AI route handlers, caching | All `/api/ai/*`, `/api/match/*`, `/api/proposals/draft/*` |
| DEVOPS-AGENT | Vercel deployment, env config, Supabase setup | Infrastructure |
| REVIEW-AGENT | Security audit, RLS check, type safety | All code |

---

# READY?

```bash
/generate-prp INITIAL.md
```

Then:

```bash
/execute-prp PRPs/talentstage-prp.md
```
