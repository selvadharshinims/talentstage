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
-- =========================================================================
-- TalentStage — Row Level Security policies
-- Every table has RLS ON with explicit policies. Service role bypasses.
-- =========================================================================

-- Enable RLS on every table -----------------------------------------------

alter table public.users                enable row level security;
alter table public.freelancer_profiles  enable row level security;
alter table public.portfolio_projects   enable row level security;
alter table public.skill_tests          enable row level security;
alter table public.skill_badges         enable row level security;
alter table public.projects             enable row level security;
alter table public.proposals            enable row level security;
alter table public.contracts            enable row level security;
alter table public.milestones           enable row level security;
alter table public.transactions         enable row level security;
alter table public.reviews              enable row level security;
alter table public.messages             enable row level security;
alter table public.posts                enable row level security;
alter table public.post_likes           enable row level security;
alter table public.challenges           enable row level security;
alter table public.mentorships          enable row level security;
alter table public.subscriptions        enable row level security;
alter table public.ai_cache             enable row level security;

-- Helper: is current user the client/freelancer on contract --------------

create or replace function public.is_contract_party(contract_uuid uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.contracts c
    where c.id = contract_uuid
      and (c.freelancer_id = auth.uid() or c.client_id = auth.uid())
  );
$$;

-- users: public read, owner update ---------------------------------------

create policy users_select_all on public.users
  for select using (true);
create policy users_update_self on public.users
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- freelancer_profiles: public read, owner write --------------------------

create policy fp_select_all on public.freelancer_profiles
  for select using (true);
create policy fp_insert_self on public.freelancer_profiles
  for insert with check (auth.uid() = user_id);
create policy fp_update_self on public.freelancer_profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy fp_delete_self on public.freelancer_profiles
  for delete using (auth.uid() = user_id);

-- portfolio_projects: public read, owner write ---------------------------

create policy pp_select_all on public.portfolio_projects
  for select using (true);
create policy pp_insert_self on public.portfolio_projects
  for insert with check (auth.uid() = user_id);
create policy pp_update_self on public.portfolio_projects
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy pp_delete_self on public.portfolio_projects
  for delete using (auth.uid() = user_id);

-- skill_tests: owner only ------------------------------------------------

create policy st_select_self on public.skill_tests
  for select using (auth.uid() = user_id);
create policy st_insert_self on public.skill_tests
  for insert with check (auth.uid() = user_id);
create policy st_update_self on public.skill_tests
  for update using (auth.uid() = user_id);

-- skill_badges: public read, owner write (server) ------------------------

create policy sb_select_all on public.skill_badges
  for select using (true);
-- Only service role can mint badges (insert/update), so no insert/update policy for authenticated.

-- projects: open ones public, owner sees own (any status), owner writes --

create policy projects_select_public on public.projects
  for select using (status = 'open' or client_id = auth.uid() or exists (
    select 1 from public.contracts c where c.project_id = projects.id and c.freelancer_id = auth.uid()
  ));
create policy projects_insert_self on public.projects
  for insert with check (auth.uid() = client_id);
create policy projects_update_self on public.projects
  for update using (auth.uid() = client_id) with check (auth.uid() = client_id);
create policy projects_delete_self on public.projects
  for delete using (auth.uid() = client_id);

-- proposals: project owner OR proposal author -----------------------------

create policy proposals_select on public.proposals
  for select using (
    freelancer_id = auth.uid()
    or exists (select 1 from public.projects p where p.id = proposals.project_id and p.client_id = auth.uid())
  );
create policy proposals_insert_self on public.proposals
  for insert with check (auth.uid() = freelancer_id);
create policy proposals_update_author on public.proposals
  for update using (auth.uid() = freelancer_id) with check (auth.uid() = freelancer_id);

-- contracts: party only ---------------------------------------------------

create policy contracts_select_party on public.contracts
  for select using (auth.uid() in (freelancer_id, client_id));
-- Contracts are created server-side from accepted proposals; no client insert policy.

-- milestones: contract parties --------------------------------------------

create policy milestones_select_party on public.milestones
  for select using (public.is_contract_party(contract_id));
create policy milestones_insert_party on public.milestones
  for insert with check (public.is_contract_party(contract_id));
create policy milestones_update_party on public.milestones
  for update using (public.is_contract_party(contract_id));

-- transactions: party / owner read; writes via server only ---------------

create policy transactions_select_party on public.transactions
  for select using (
    user_id = auth.uid()
    or (contract_id is not null and public.is_contract_party(contract_id))
  );

-- reviews: public read, party of completed contract can insert -----------

create policy reviews_select_all on public.reviews
  for select using (true);
create policy reviews_insert_party on public.reviews
  for insert with check (
    auth.uid() = reviewer_id
    and exists (
      select 1 from public.contracts c
      where c.id = contract_id
        and c.status = 'completed'
        and auth.uid() in (c.freelancer_id, c.client_id)
    )
  );

-- messages: sender or receiver only --------------------------------------

create policy messages_select_party on public.messages
  for select using (auth.uid() in (sender_id, receiver_id));
create policy messages_insert_sender on public.messages
  for insert with check (auth.uid() = sender_id);

-- posts: public read, author write ---------------------------------------

create policy posts_select_all on public.posts for select using (true);
create policy posts_insert_self on public.posts
  for insert with check (auth.uid() = user_id);
create policy posts_update_self on public.posts
  for update using (auth.uid() = user_id);
create policy posts_delete_self on public.posts
  for delete using (auth.uid() = user_id);

create policy post_likes_select_all on public.post_likes for select using (true);
create policy post_likes_insert_self on public.post_likes
  for insert with check (auth.uid() = user_id);
create policy post_likes_delete_self on public.post_likes
  for delete using (auth.uid() = user_id);

-- challenges: public read; writes via service role ----------------------

create policy challenges_select_all on public.challenges for select using (true);

-- mentorships: party only -----------------------------------------------

create policy mentorships_select_party on public.mentorships
  for select using (auth.uid() in (mentor_id, mentee_id));
create policy mentorships_insert_self on public.mentorships
  for insert with check (auth.uid() = mentee_id);

-- subscriptions: owner read only -----------------------------------------

create policy subs_select_self on public.subscriptions
  for select using (auth.uid() = user_id);

-- ai_cache: server-only access (no policies = no access for anon/auth)

-- Storage policies -------------------------------------------------------

insert into storage.buckets (id, name, public)
  values ('portfolio', 'portfolio', true) on conflict do nothing;
insert into storage.buckets (id, name, public)
  values ('avatars', 'avatars', true) on conflict do nothing;
insert into storage.buckets (id, name, public)
  values ('deliverables', 'deliverables', false) on conflict do nothing;
insert into storage.buckets (id, name, public)
  values ('verification', 'verification', false) on conflict do nothing;

create policy "portfolio_public_read" on storage.objects
  for select using (bucket_id = 'portfolio');
create policy "portfolio_owner_write" on storage.objects
  for insert with check (bucket_id = 'portfolio' and auth.role() = 'authenticated' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "portfolio_owner_update" on storage.objects
  for update using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "portfolio_owner_delete" on storage.objects
  for delete using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');
create policy "avatars_owner_write" on storage.objects
  for insert with check (bucket_id = 'avatars' and auth.role() = 'authenticated' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_owner_update" on storage.objects
  for update using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "deliverables_party_read" on storage.objects
  for select using (
    bucket_id = 'deliverables' and (
      (storage.foldername(name))[1] = auth.uid()::text
      -- Additional access granted via signed URLs from server when client is a contract party
    )
  );
create policy "deliverables_owner_write" on storage.objects
  for insert with check (bucket_id = 'deliverables' and auth.role() = 'authenticated' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "verification_owner_only" on storage.objects
  for all using (bucket_id = 'verification' and (storage.foldername(name))[1] = auth.uid()::text);
-- =========================================================================
-- Completeness score function
-- Recomputes a 0..100 score for a freelancer based on filled fields.
-- =========================================================================

create or replace function public.compute_completeness_score(target_user_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  score int := 0;
  fp record;
  portfolio_count int;
  badge_count int;
begin
  -- Base profile (users table)
  select u.* into fp from public.users u where u.id = target_user_id;
  if fp.avatar_url is not null and length(fp.avatar_url) > 0 then score := score + 5; end if;
  if fp.name is not null and length(fp.name) > 0 then score := score + 5; end if;
  if fp.verified then score := score + 10; end if;

  -- Freelancer profile fields
  select * into fp from public.freelancer_profiles where user_id = target_user_id;
  if fp is not null then
    if fp.bio is not null and length(fp.bio) >= 50 then score := score + 15; end if;
    if fp.hourly_rate is not null and fp.hourly_rate > 0 then score := score + 10; end if;
    if fp.availability is not null then score := score + 5; end if;
    if array_length(fp.skills, 1) >= 3 then score := score + 15; end if;
    if jsonb_array_length(fp.education) >= 1 then score := score + 5; end if;
    if jsonb_array_length(fp.experience) >= 1 then score := score + 5; end if;
  end if;

  -- Portfolio count
  select count(*) into portfolio_count from public.portfolio_projects where user_id = target_user_id;
  if portfolio_count >= 1 then score := score + 10; end if;
  if portfolio_count >= 3 then score := score + 5; end if;

  -- Verified skill badges
  select count(*) into badge_count from public.skill_badges where user_id = target_user_id;
  if badge_count >= 1 then score := score + 10; end if;

  if score > 100 then score := 100; end if;

  update public.users set completeness_score = score where id = target_user_id;
  return score;
end;
$$;
-- =========================================================================
-- Accept-proposal-creates-contract transactional function
-- - Marks accepted proposal accepted
-- - Marks all other pending proposals on the project rejected
-- - Creates the contract row
-- - Flips project status to in_progress
-- Returns the new contract id.
-- =========================================================================

create or replace function public.accept_proposal(proposal_uuid uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  p record;
  client uuid;
  new_contract_id uuid;
begin
  select pr.*, prj.client_id as client_uid, prj.status as project_status
    into p
    from public.proposals pr
    join public.projects prj on prj.id = pr.project_id
    where pr.id = proposal_uuid
    for update;

  if not found then raise exception 'proposal_not_found'; end if;
  if p.client_uid <> auth.uid() then raise exception 'unauthorized'; end if;
  if p.status <> 'pending' then raise exception 'proposal_not_pending'; end if;
  if p.project_status <> 'open' then raise exception 'project_not_open'; end if;

  -- Accept this proposal
  update public.proposals set status = 'accepted' where id = proposal_uuid;
  -- Reject all other pending proposals on this project
  update public.proposals set status = 'rejected'
    where project_id = p.project_id and id <> proposal_uuid and status = 'pending';
  -- Flip project state
  update public.projects set status = 'in_progress' where id = p.project_id;

  -- Create contract
  insert into public.contracts (project_id, proposal_id, freelancer_id, client_id, agreed_amount)
  values (p.project_id, proposal_uuid, p.freelancer_id, p.client_uid, p.bid_amount)
  returning id into new_contract_id;

  return new_contract_id;
end;
$$;

-- =========================================================================
-- Approve milestone — state machine guard
-- - Verifies caller is the client of the contract
-- - Milestone must be in 'submitted' status
-- - Moves to 'approved'; payment route handler then flips to 'paid'
-- =========================================================================

create or replace function public.approve_milestone(milestone_uuid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  m record;
begin
  select ms.*, c.client_id, c.freelancer_id
    into m
    from public.milestones ms
    join public.contracts c on c.id = ms.contract_id
    where ms.id = milestone_uuid
    for update;

  if not found then raise exception 'milestone_not_found'; end if;
  if m.client_id <> auth.uid() then raise exception 'unauthorized'; end if;
  if m.status <> 'submitted' then raise exception 'milestone_not_submitted'; end if;

  update public.milestones
    set status = 'approved', approved_at = now()
    where id = milestone_uuid;
end;
$$;

-- =========================================================================
-- Submit milestone deliverable
-- =========================================================================

create or replace function public.submit_milestone(milestone_uuid uuid, deliverables text[])
returns void language plpgsql security definer set search_path = public as $$
declare
  m record;
begin
  select ms.*, c.freelancer_id
    into m
    from public.milestones ms
    join public.contracts c on c.id = ms.contract_id
    where ms.id = milestone_uuid
    for update;

  if not found then raise exception 'milestone_not_found'; end if;
  if m.freelancer_id <> auth.uid() then raise exception 'unauthorized'; end if;
  if m.status <> 'pending' then raise exception 'milestone_not_pending'; end if;

  update public.milestones
    set status = 'submitted', submitted_at = now(), deliverable_urls = deliverables
    where id = milestone_uuid;
end;
$$;

-- =========================================================================
-- Mark contract completed when all milestones are paid
-- (Called by server after a successful payout.)
-- =========================================================================

create or replace function public.maybe_complete_contract(contract_uuid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  pending_count int;
begin
  select count(*) into pending_count
    from public.milestones where contract_id = contract_uuid and status <> 'paid';

  if pending_count = 0 then
    update public.contracts
      set status = 'completed', completed_at = now()
      where id = contract_uuid and status = 'active';
    update public.projects
      set status = 'completed'
      where id = (select project_id from public.contracts where id = contract_uuid);
  end if;
end;
$$;
