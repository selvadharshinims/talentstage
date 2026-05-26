import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { SmartMatchView } from '@/components/projects/smart-match-view';

export default async function SmartMatchPage({ params }: { params: { id: string } }) {
  const profile = await requireRole();
  const supabase = createSupabaseServerClient();

  const { data: project } = await supabase
    .from('projects')
    .select('id, title, client_id')
    .eq('id', params.id)
    .maybeSingle();
  if (!project) notFound();
  if (project.client_id !== profile.id) redirect(`/projects/${project.id}`);

  return (
    <div className="container max-w-4xl py-8">
      <h1 className="text-2xl font-bold">Smart Match</h1>
      <p className="text-sm text-muted-foreground">AI ranks the best freelancers for {project.title}.</p>
      <div className="mt-6">
        <SmartMatchView projectId={project.id} />
      </div>
    </div>
  );
}
