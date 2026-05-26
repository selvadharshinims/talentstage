import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { ProposalReviewTable } from '@/components/proposals/proposal-review-table';

export default async function ProposalReviewPage({ params }: { params: { id: string } }) {
  const profile = await requireRole();
  const supabase = createSupabaseServerClient();

  const { data: project } = await supabase
    .from('projects')
    .select('id, title, client_id, status')
    .eq('id', params.id)
    .maybeSingle();
  if (!project) notFound();
  if (project.client_id !== profile.id) redirect(`/projects/${project.id}`);

  const { data: rawProposals } = await supabase
    .from('proposals')
    .select(
      'id, bid_amount, timeline_days, cover_message, ai_score, status, created_at, freelancer:freelancer_id(id, name, avatar_url, verified, completeness_score)',
    )
    .eq('project_id', project.id)
    .order('created_at', { ascending: false });

  // PostgREST returns the embedded relation as an array even for to-one joins
  // until generated types are wired up. Normalize here.
  type FreelancerEmbed = { id: string; name: string | null; avatar_url: string | null; verified: boolean; completeness_score: number };
  const proposals = (rawProposals ?? []).map((p: Record<string, unknown>) => {
    const fr = p.freelancer as FreelancerEmbed | FreelancerEmbed[] | null;
    return {
      ...(p as Omit<typeof p, 'freelancer'>),
      freelancer: Array.isArray(fr) ? fr[0] ?? null : fr,
    };
  }) as Array<{
    id: string;
    bid_amount: number;
    timeline_days: number;
    cover_message: string;
    ai_score: unknown;
    status: string;
    created_at: string;
    freelancer: FreelancerEmbed | null;
  }>;

  return (
    <div className="container max-w-5xl py-8">
      <h1 className="text-2xl font-bold">Proposals for {project.title}</h1>
      <p className="text-sm text-muted-foreground">{proposals.length} proposal{proposals.length === 1 ? '' : 's'}.</p>
      <div className="mt-6">
        <ProposalReviewTable
          projectId={project.id}
          proposals={proposals as never}
          projectStatus={project.status}
        />
      </div>
    </div>
  );
}
