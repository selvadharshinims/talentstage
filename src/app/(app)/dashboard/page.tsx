import Link from 'next/link';
import { requireRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { formatINR } from '@/lib/utils';

type MaybeArr<T> = T | T[] | null;
function pickTitle(v: MaybeArr<{ title: string | null }>): string {
  if (!v) return '(project)';
  if (Array.isArray(v)) return v[0]?.title ?? '(project)';
  return v.title ?? '(project)';
}

export default async function DashboardPage() {
  const profile = await requireRole();
  const supabase = createSupabaseServerClient();
  const isFreelancer = profile.role === 'freelancer' || profile.role === 'both';
  const isClient = profile.role === 'client' || profile.role === 'both';

  const [projectsRes, proposalsRes, contractsRes, earningsRes] = await Promise.all([
    isClient
      ? supabase.from('projects').select('id, title, status').eq('client_id', profile.id).order('created_at', { ascending: false }).limit(5)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string; status: string }> }),
    isFreelancer
      ? supabase.from('proposals').select('id, status, project_id, projects(title)').eq('freelancer_id', profile.id).limit(5)
      : Promise.resolve({ data: [] as Array<{ id: string; status: string; project_id: string; projects: { title: string } | null }> }),
    supabase
      .from('contracts')
      .select('id, status, agreed_amount, project_id, projects(title)')
      .or(`freelancer_id.eq.${profile.id},client_id.eq.${profile.id}`)
      .order('created_at', { ascending: false })
      .limit(5),
    isFreelancer
      ? supabase.from('transactions').select('net_amount').eq('user_id', profile.id).eq('type', 'payout')
      : Promise.resolve({ data: [] as Array<{ net_amount: number }> }),
  ]);

  const earnings = (earningsRes.data ?? []).reduce((sum, t) => sum + Number(t.net_amount ?? 0), 0);

  return (
    <div className="container py-8 space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {profile.name ?? 'there'}</h1>
          <p className="text-sm text-muted-foreground">Role: {profile.role}</p>
        </div>
        <div className="flex gap-2">
          {isClient && (
            <Button asChild>
              <Link href="/dashboard/projects/new">Post a project</Link>
            </Button>
          )}
          {isFreelancer && (
            <Button variant="outline" asChild>
              <Link href="/projects">Browse projects</Link>
            </Button>
          )}
        </div>
      </header>

      {isFreelancer && (
        <Card>
          <CardHeader>
            <CardTitle>Profile completeness</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Progress value={profile.completeness_score} />
            <p className="text-sm text-muted-foreground">{profile.completeness_score}/100 — keep filling fields to boost discoverability.</p>
            <div className="flex gap-2 pt-2">
              <Button size="sm" variant="outline" asChild>
                <Link href="/dashboard/portfolio">Manage portfolio</Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link href="/onboarding/profile">Edit profile</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {isClient && (
          <Card>
            <CardHeader>
              <CardTitle>Your projects</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(projectsRes.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No projects yet. <Link className="text-primary" href="/dashboard/projects/new">Post one →</Link></p>
              ) : (
                projectsRes.data!.map((p) => (
                  <Link key={p.id} href={`/projects/${p.id}`} className="block rounded-md p-2 hover:bg-accent">
                    <p className="text-sm font-medium">{p.title}</p>
                    <p className="text-xs text-muted-foreground">{p.status}</p>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        )}

        {isFreelancer && (
          <Card>
            <CardHeader>
              <CardTitle>Your proposals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(proposalsRes.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No proposals yet.</p>
              ) : (
                proposalsRes.data!.map((p) => (
                  <Link key={p.id} href={`/projects/${p.project_id}`} className="block rounded-md p-2 hover:bg-accent">
                    <p className="text-sm font-medium">{pickTitle(p.projects as MaybeArr<{ title: string | null }>)}</p>
                    <p className="text-xs text-muted-foreground">{p.status}</p>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Active contracts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(contractsRes.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No contracts yet.</p>
            ) : (
              contractsRes.data!.map((c) => (
                <Link key={c.id} href={`/dashboard/contracts/${c.id}`} className="flex items-center justify-between rounded-md p-2 hover:bg-accent">
                  <div>
                    <p className="text-sm font-medium">{pickTitle(c.projects as MaybeArr<{ title: string | null }>)}</p>
                    <p className="text-xs text-muted-foreground">{c.status}</p>
                  </div>
                  <p className="text-sm font-mono">{formatINR(Number(c.agreed_amount))}</p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {isFreelancer && (
          <Card>
            <CardHeader>
              <CardTitle>Total earnings</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{formatINR(earnings)}</p>
              <p className="text-sm text-muted-foreground">After 10% platform commission.</p>
              <Button size="sm" variant="outline" className="mt-3" asChild>
                <Link href="/dashboard/earnings">View earnings</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
