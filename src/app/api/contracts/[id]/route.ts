import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const { error, supabase } = await requireApiUser();
  if (error) return error;

  const { data: contract, error: dbErr } = await supabase
    .from('contracts')
    .select(
      '*, projects(id, title), freelancer:freelancer_id(id, name, avatar_url), client:client_id(id, name, avatar_url)',
    )
    .eq('id', ctx.params.id)
    .maybeSingle();
  if (dbErr) return apiError('db_error', 500, dbErr.message);
  if (!contract) return apiError('not_found', 404);

  const { data: milestones } = await supabase
    .from('milestones')
    .select('*')
    .eq('contract_id', contract.id)
    .order('created_at', { ascending: true });

  return NextResponse.json({ contract, milestones: milestones ?? [] });
}
