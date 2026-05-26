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
