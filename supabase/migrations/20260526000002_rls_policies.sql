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
