import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { TopNav } from '@/components/shared/nav';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatINR, relativeTime } from '@/lib/utils';

interface ProjectListRow {
  id: string;
  title: string;
  description: string;
  required_skills: string[];
  budget_min: number | null;
  budget_max: number | null;
  type: 'fixed' | 'hourly';
  created_at: string;
  users: { name: string | null } | { name: string | null }[] | null;
}

function clientName(users: ProjectListRow['users']): string {
  if (!users) return 'Anonymous client';
  if (Array.isArray(users)) return users[0]?.name ?? 'Anonymous client';
  return users.name ?? 'Anonymous client';
}

export default async function ProjectsBoardPage() {
  const supabase = createSupabaseServerClient();
  const { data: projects } = (await supabase
    .from('projects')
    .select('id, title, description, required_skills, budget_min, budget_max, type, created_at, users:client_id(name)')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(50)) as { data: ProjectListRow[] | null };

  return (
    <div>
      <TopNav />
      <div className="container max-w-4xl py-8 space-y-4">
        <h1 className="text-2xl font-bold">Open projects</h1>
        <p className="text-sm text-muted-foreground">{(projects ?? []).length} project{projects?.length === 1 ? '' : 's'} looking for talent.</p>
        <div className="space-y-3">
          {(projects ?? []).map((p) => (
            <Link key={p.id} href={`/projects/${p.id}`}>
              <Card className="transition-colors hover:bg-accent">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold">{p.title}</h3>
                      <p className="text-xs text-muted-foreground">
                        {clientName(p.users)} · {relativeTime(p.created_at)}
                      </p>
                    </div>
                    <Badge variant="outline">{p.type}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{p.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex flex-wrap gap-1">
                      {p.required_skills.slice(0, 5).map((s: string) => (
                        <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                    {p.budget_min !== null && p.budget_max !== null && (
                      <p className="text-sm font-mono">
                        {formatINR(Number(p.budget_min))} – {formatINR(Number(p.budget_max))}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
        {(projects ?? []).length === 0 && (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              No open projects right now. Check back soon.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
