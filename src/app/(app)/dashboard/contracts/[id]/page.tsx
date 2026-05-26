import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { ContractDetailView } from '@/components/contracts/contract-detail-view';

export default async function ContractDetailPage({ params }: { params: { id: string } }) {
  const profile = await requireRole();
  const supabase = createSupabaseServerClient();

  const { data: contract } = await supabase
    .from('contracts')
    .select('*, projects(id, title), freelancer:freelancer_id(id, name, avatar_url), client:client_id(id, name, avatar_url)')
    .eq('id', params.id)
    .maybeSingle();
  if (!contract) notFound();

  const { data: milestones } = await supabase
    .from('milestones')
    .select('*')
    .eq('contract_id', contract.id)
    .order('created_at', { ascending: true });

  const role = contract.client_id === profile.id ? 'client' : 'freelancer';

  return (
    <div className="container max-w-3xl py-8 space-y-6">
      <div>
        <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">← Dashboard</Link>
        <h1 className="text-2xl font-bold mt-2">Contract: {contract.projects?.title}</h1>
        <p className="text-sm text-muted-foreground">
          Status: {contract.status} · You are the {role}
        </p>
      </div>
      <ContractDetailView contract={contract} milestones={milestones ?? []} role={role} />
    </div>
  );
}
