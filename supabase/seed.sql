-- =========================================================================
-- TalentStage — Demo Seed Data
-- 10 freelancers, 3 clients, 5 projects, 8 proposals, 2 completed contracts.
-- NOTE: This bypasses RLS (runs as service role via supabase db reset).
-- Auth user records must be created manually OR via signup script — this
-- seed only populates the public schema. For local dev, run `npm run seed`
-- AFTER `supabase db reset` to also create auth.users entries via the
-- admin client.
-- =========================================================================

-- The actual seeding is handled by scripts/seed.ts because we need to create
-- auth.users records first (which trigger users-row creation via our handler),
-- then populate profiles/portfolios/projects/etc. with consistent UUIDs.
--
-- This file intentionally left as a placeholder so `supabase db reset` won't
-- fail. Run `npm run seed` after reset to populate demo data.

select 'TalentStage schema ready. Run `npm run seed` to populate demo data.' as message;
