import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  // Verify caller owns the project.
  const { data: project } = await supabase
    .from('projects')
    .select('client_id')
    .eq('id', ctx.params.id)
    .maybeSingle();
  if (!project) return apiError('not_found', 404);
  if (project.client_id !== user.id) return apiError('forbidden', 403);

  const { data, error: dbErr } = await supabase
    .from('proposals')
    .select(
      '*, freelancer:freelancer_id(id, name, avatar_url, verified, completeness_score), profile:freelancer_id(freelancer_profiles(hourly_rate, skills))',
    )
    .eq('project_id', ctx.params.id)
    .order('created_at', { ascending: false });
  if (dbErr) return apiError('db_error', 500, dbErr.message);

  return NextResponse.json({ proposals: data ?? [] });
}
