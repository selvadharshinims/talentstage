import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { apiError } from '@/lib/auth/api-guard';

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const [{ data: user }, { data: profile }, { data: portfolio }, { data: badges }] = await Promise.all([
    supabase.from('users').select('id, name, avatar_url, verified, completeness_score').eq('id', ctx.params.id).maybeSingle(),
    supabase.from('freelancer_profiles').select('*').eq('user_id', ctx.params.id).maybeSingle(),
    supabase.from('portfolio_projects').select('*').eq('user_id', ctx.params.id).order('created_at', { ascending: false }),
    supabase.from('skill_badges').select('*').eq('user_id', ctx.params.id),
  ]);
  if (!user) return apiError('not_found', 404);
  return NextResponse.json({ user, profile, portfolio: portfolio ?? [], badges: badges ?? [] });
}
