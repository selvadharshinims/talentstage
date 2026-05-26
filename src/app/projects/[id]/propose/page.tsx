import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { TopNav } from '@/components/shared/nav';
import { ProposeForm } from '@/components/proposals/propose-form';

export default async function ProposePage({ params }: { params: { id: string } }) {
  const profile = await requireRole();
  if (profile.role === 'client') redirect('/dashboard');

  const supabase = createSupabaseServerClient();
  const { data: project } = await supabase
    .from('projects')
    .select('id, title, description, required_skills, budget_min, budget_max, type, status, client_id')
    .eq('id', params.id)
    .maybeSingle();

  if (!project) notFound();
  if (project.client_id === profile.id) redirect(`/projects/${project.id}`);
  if (project.status !== 'open') redirect(`/projects/${project.id}`);

  // Already proposed?
  const { data: existing } = await supabase
    .from('proposals')
    .select('id')
    .eq('project_id', project.id)
    .eq('freelancer_id', profile.id)
    .maybeSingle();
  if (existing) redirect(`/projects/${project.id}`);

  return (
    <div>
      <TopNav />
      <div className="container max-w-2xl py-8">
        <h1 className="text-2xl font-bold">Submit a proposal</h1>
        <p className="text-sm text-muted-foreground">for {project.title}</p>
        <div className="mt-6">
          <ProposeForm project={project} />
        </div>
      </div>
    </div>
  );
}
