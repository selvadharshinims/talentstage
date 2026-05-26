import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { ReviewForm } from '@/components/contracts/review-form';

export default async function ReviewPage({ params }: { params: { id: string } }) {
  const profile = await requireRole();
  const supabase = createSupabaseServerClient();

  const { data: contract } = await supabase
    .from('contracts')
    .select('id, status, freelancer_id, client_id, projects(title)')
    .eq('id', params.id)
    .maybeSingle();
  if (!contract) notFound();
  if (contract.status !== 'completed') redirect(`/dashboard/contracts/${params.id}`);

  const role = contract.client_id === profile.id ? 'client' : 'freelancer';
  const revieweeId = role === 'client' ? contract.freelancer_id : contract.client_id;

  // Already reviewed?
  const { data: existing } = await supabase
    .from('reviews')
    .select('id')
    .eq('contract_id', contract.id)
    .eq('reviewer_id', profile.id)
    .maybeSingle();
  if (existing) redirect(`/dashboard/contracts/${params.id}`);

  return (
    <div className="container max-w-xl py-8">
      <h1 className="text-2xl font-bold">Leave a review</h1>
      <p className="text-sm text-muted-foreground">
        for {(() => {
          const proj = contract.projects as { title: string } | { title: string }[] | null;
          if (!proj) return '(project)';
          return Array.isArray(proj) ? proj[0]?.title ?? '(project)' : proj.title;
        })()}
      </p>
      <div className="mt-6">
        <ReviewForm contractId={contract.id} revieweeId={revieweeId} />
      </div>
    </div>
  );
}
