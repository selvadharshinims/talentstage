import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';

export async function GET() {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;
  const { data, error: dbErr } = await supabase
    .from('proposals')
    .select('*, projects(id, title, status, budget_min, budget_max)')
    .eq('freelancer_id', user.id)
    .order('created_at', { ascending: false });
  if (dbErr) return apiError('db_error', 500, dbErr.message);
  return NextResponse.json({ proposals: data ?? [] });
}
