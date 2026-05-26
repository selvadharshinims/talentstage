-- =========================================================================
-- TalentStage — Initial Schema
-- All tables, enums, indexes. RLS policies live in the next migration.
-- =========================================================================

-- Enums ------------------------------------------------------------------

create type user_role as enum ('freelancer', 'client', 'both');
create type availability_enum as enum ('full_time', 'part_time', 'project', 'unavailable');
create type test_status_enum as enum ('in_progress', 'passed', 'failed');
create type project_type_enum as enum ('fixed', 'hourly');
create type project_status_enum as enum ('open', 'in_progress', 'completed', 'cancelled');
create type proposal_status_enum as enum ('pending', 'accepted', 'rejected', 'withdrawn');
create type contract_status_enum as enum ('active', 'completed', 'cancelled');
create type milestone_status_enum as enum ('pending', 'submitted', 'approved', 'paid');
create type plan_enum as enum ('free', 'pro');

-- Helper: updated_at trigger function ------------------------------------

create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- users -------------------------------------------------------------------

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text,
  avatar_url text,
  role user_role,
  verified boolean not null default false,
  completeness_score int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger users_updated_at before update on public.users
  for each row execute function public.tg_set_updated_at();
create index users_role_idx on public.users(role);

-- Auto-create users row on auth.users signup
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- freelancer_profiles ----------------------------------------------------

create table public.freelancer_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  bio text,
  hourly_rate numeric(10, 2),
  availability availability_enum,
  education jsonb not null default '[]'::jsonb,
  experience jsonb not null default '[]'::jsonb,
  skills text[] not null default array[]::text[],
  updated_at timestamptz not null default now()
);
create trigger freelancer_profiles_updated_at before update on public.freelancer_profiles
  for each row execute function public.tg_set_updated_at();
create index freelancer_profiles_skills_idx on public.freelancer_profiles using gin(skills);

-- portfolio_projects -----------------------------------------------------

create table public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  tech_stack text[] not null default array[]::text[],
  category text,
  media_urls text[] not null default array[]::text[],
  live_link text,
  created_at timestamptz not null default now()
);
create index portfolio_projects_user_idx on public.portfolio_projects(user_id);

-- skill_tests ------------------------------------------------------------

create table public.skill_tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  skill text not null,
  questions jsonb not null,
  answers jsonb,
  score int,
  status test_status_enum not null default 'in_progress',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index skill_tests_user_idx on public.skill_tests(user_id);

-- skill_badges -----------------------------------------------------------

create table public.skill_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  skill text not null,
  score int not null,
  verified_at timestamptz not null default now(),
  test_id uuid references public.skill_tests(id) on delete set null,
  unique (user_id, skill)
);
create index skill_badges_user_idx on public.skill_badges(user_id);

-- projects ---------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text not null,
  required_skills text[] not null default array[]::text[],
  budget_min numeric(10, 2),
  budget_max numeric(10, 2),
  deadline date,
  type project_type_enum not null default 'fixed',
  status project_status_enum not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger projects_updated_at before update on public.projects
  for each row execute function public.tg_set_updated_at();
create index projects_status_idx on public.projects(status);
create index projects_client_idx on public.projects(client_id);
create index projects_skills_idx on public.projects using gin(required_skills);

-- proposals --------------------------------------------------------------

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  freelancer_id uuid not null references public.users(id) on delete cascade,
  bid_amount numeric(10, 2) not null,
  timeline_days int not null,
  cover_message text not null,
  ai_score jsonb,
  status proposal_status_enum not null default 'pending',
  created_at timestamptz not null default now(),
  unique (project_id, freelancer_id)
);
create index proposals_project_idx on public.proposals(project_id);
create index proposals_freelancer_idx on public.proposals(freelancer_id);
create index proposals_status_idx on public.proposals(status);

-- contracts --------------------------------------------------------------

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  proposal_id uuid not null references public.proposals(id) on delete restrict,
  freelancer_id uuid not null references public.users(id) on delete restrict,
  client_id uuid not null references public.users(id) on delete restrict,
  agreed_amount numeric(10, 2) not null,
  status contract_status_enum not null default 'active',
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index contracts_project_idx on public.contracts(project_id);
create index contracts_freelancer_idx on public.contracts(freelancer_id);
create index contracts_client_idx on public.contracts(client_id);

-- milestones -------------------------------------------------------------

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  title text not null,
  amount numeric(10, 2) not null,
  due_date date,
  status milestone_status_enum not null default 'pending',
  deliverable_urls text[] not null default array[]::text[],
  submitted_at timestamptz,
  approved_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index milestones_contract_idx on public.milestones(contract_id);
create index milestones_status_idx on public.milestones(status);

-- transactions -----------------------------------------------------------

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid references public.contracts(id) on delete set null,
  milestone_id uuid references public.milestones(id) on delete set null,
  user_id uuid references public.users(id) on delete set null,
  amount numeric(10, 2) not null,
  commission numeric(10, 2) not null default 0,
  net_amount numeric(10, 2) not null,
  type text not null,
  razorpay_order_id text,
  razorpay_payment_id text,
  razorpay_signature text,
  metadata jsonb,
  created_at timestamptz not null default now()
);
create index transactions_contract_idx on public.transactions(contract_id);
create index transactions_user_idx on public.transactions(user_id);

-- reviews ----------------------------------------------------------------

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  reviewer_id uuid not null references public.users(id) on delete cascade,
  reviewee_id uuid not null references public.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (contract_id, reviewer_id)
);
create index reviews_reviewee_idx on public.reviews(reviewee_id);

-- messages ---------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.users(id) on delete cascade,
  receiver_id uuid not null references public.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);
create index messages_project_idx on public.messages(project_id, created_at desc);
create index messages_pair_idx on public.messages(sender_id, receiver_id, created_at desc);

-- community: posts, challenges, mentorships ------------------------------

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  media_urls text[] not null default array[]::text[],
  likes_count int not null default 0,
  created_at timestamptz not null default now()
);
create index posts_created_idx on public.posts(created_at desc);

create table public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  week_of date not null,
  top_submission_id uuid
);

create table public.mentorships (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.users(id) on delete cascade,
  mentee_id uuid not null references public.users(id) on delete cascade,
  price numeric(10, 2) not null,
  status text not null default 'requested',
  scheduled_at timestamptz,
  created_at timestamptz not null default now()
);

-- subscriptions ----------------------------------------------------------

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  plan plan_enum not null default 'free',
  active_until timestamptz,
  razorpay_subscription_id text,
  created_at timestamptz not null default now()
);
-- One row per user can have no expiry (treated as the active free/pro tier).
-- For paid expiring subs the app sorts by created_at desc when reading the active plan.
create unique index subscriptions_user_no_expiry_idx on public.subscriptions(user_id) where active_until is null;
create index subscriptions_user_active_until_idx on public.subscriptions(user_id, active_until desc);

-- AI cache ----------------------------------------------------------------

create table public.ai_cache (
  cache_key text primary key,
  response jsonb not null,
  model text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);
create index ai_cache_expires_idx on public.ai_cache(expires_at);
