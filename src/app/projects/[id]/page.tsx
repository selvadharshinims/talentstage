import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/auth/session';
import { TopNav } from '@/components/shared/nav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatINR, relativeTime } from '@/lib/utils';

export default async function ProjectDetailPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const user = await getSession();

  const { data: project } = await supabase
    .from('projects')
    .select('*, users:client_id(id, name, avatar_url)')
    .eq('id', params.id)
    .maybeSingle();
  if (!project) notFound();

  // Has the current freelancer already proposed?
  let existing: { id: string; status: string } | null = null;
  if (user && user.id !== project.client_id) {
    const { data } = await supabase
      .from('proposals')
      .select('id, status')
      .eq('project_id', project.id)
      .eq('freelancer_id', user.id)
      .maybeSingle();
    existing = data ?? null;
  }

  const isClient = user?.id === project.client_id;

  return (
    <div>
      <TopNav />
      <div className="container max-w-3xl py-8 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link href="/projects" className="hover:text-foreground">← Back to projects</Link>
          </div>
          <h1 className="text-3xl font-bold">{project.title}</h1>
          <p className="text-sm text-muted-foreground">
            Posted by {project.users?.name ?? 'Anonymous'} · {relativeTime(project.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="outline">{project.type}</Badge>
          <Badge variant={project.status === 'open' ? 'success' : 'secondary'}>{project.status}</Badge>
          {project.budget_min !== null && project.budget_max !== null && (
            <p className="text-sm font-mono">
              {formatINR(Number(project.budget_min))} – {formatINR(Number(project.budget_max))}
            </p>
          )}
        </div>

        <Card>
          <CardHeader><CardTitle>Brief</CardTitle></CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm">{project.description}</p>
            <div className="mt-4 flex flex-wrap gap-1">
              {project.required_skills.map((s: string) => (
                <Badge key={s} variant="secondary">{s}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-2">
          {!user && (
            <Button asChild>
              <Link href="/login">Sign in to submit a proposal</Link>
            </Button>
          )}
          {user && !isClient && project.status === 'open' && !existing && (
            <Button asChild>
              <Link href={`/projects/${project.id}/propose`}>Submit proposal</Link>
            </Button>
          )}
          {existing && (
            <Badge variant="outline">Your proposal: {existing.status}</Badge>
          )}
          {isClient && (
            <>
              <Button asChild>
                <Link href={`/dashboard/projects/${project.id}/proposals`}>View proposals</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/dashboard/projects/${project.id}/matches`}>Run Smart Match</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
