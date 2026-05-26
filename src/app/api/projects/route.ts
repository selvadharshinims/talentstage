import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { createProjectSchema } from '@/lib/validations/projects';

export async function GET(req: Request) {
  const supabase = createSupabaseServerClient();
  const url = new URL(req.url);
  const skill = url.searchParams.get('skill');
  const type = url.searchParams.get('type');
  const minBudget = Number(url.searchParams.get('min') ?? 0);

  let q = supabase
    .from('projects')
    .select('*, users:client_id(name, avatar_url)')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(50);
  if (skill) q = q.contains('required_skills', [skill]);
  if (type === 'fixed' || type === 'hourly') q = q.eq('type', type);
  if (minBudget > 0) q = q.gte('budget_max', minBudget);

  const { data, error } = await q;
  if (error) return apiError('db_error', 500, error.message);
  return NextResponse.json({ projects: data ?? [] });
}

export async function POST(req: Request) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { data, error: insErr } = await supabase
    .from('projects')
    .insert({ ...parsed.data, client_id: user.id })
    .select()
    .single();
  if (insErr) return apiError('db_error', 500, insErr.message);
  return NextResponse.json({ project: data }, { status: 201 });
}
