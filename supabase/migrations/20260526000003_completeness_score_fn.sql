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
