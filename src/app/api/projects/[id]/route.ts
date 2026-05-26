import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { apiError } from '@/lib/auth/api-guard';

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('projects')
    .select('*, users:client_id(id, name, avatar_url)')
    .eq('id', ctx.params.id)
    .maybeSingle();
  if (error) return apiError('db_error', 500, error.message);
  if (!data) return apiError('not_found', 404);
  return NextResponse.json({ project: data });
}
