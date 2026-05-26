'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatINR } from '@/lib/utils';

interface MatchProfile {
  user_id: string;
  name: string | null;
  skills: string[];
  hourly_rate: number | null;
  rating_avg: number | null;
  badges: string[];
  portfolio_count: number;
}

interface Match {
  user_id: string;
  skill_fit: number;
  portfolio_quality: number;
  rating: number;
  budget_alignment: number;
  overall: number;
  reasoning: string;
  profile: MatchProfile | null;
}

export function SmartMatchView({ projectId }: { projectId: string }) {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    const res = await fetch(`/api/match/project/${projectId}`, { method: 'POST' });
    setLoading(false);
    if (!res.ok) {
      toast.error('Smart Match failed');
      return;
    }
    const { matches } = await res.json();
    setMatches(matches);
  }

  if (matches === null) {
    return (
      <Card className="text-center">
        <CardContent className="py-12 space-y-4">
          <Sparkles className="mx-auto h-10 w-10 text-primary" />
          <div>
            <p className="font-semibold">Find the top freelancers for this project</p>
            <p className="text-sm text-muted-foreground">Claude scans your candidate pool and ranks the top 5 with reasoning.</p>
          </div>
          <Button onClick={run} disabled={loading} size="lg">
            {loading ? 'Matching…' : 'Run Smart Match'}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (matches.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          No matches found. Try adjusting the required skills on your project.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Button variant="outline" size="sm" onClick={run} disabled={loading}>
        <Sparkles className="mr-1 h-3 w-3" />
        Re-run
      </Button>
      {matches.map((m, i) => (
        <Card key={m.user_id} className={i === 0 ? 'border-primary' : ''}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                  #{i + 1}
                </div>
                <Avatar>
                  <AvatarFallback>{m.profile?.name?.slice(0, 2).toUpperCase() ?? '??'}</AvatarFallback>
                </Avatar>
                <div>
                  <Link href={`/freelancers/${m.user_id}`} className="font-semibold hover:underline">
                    {m.profile?.name ?? 'Unnamed'}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {m.profile?.hourly_rate ? formatINR(Number(m.profile.hourly_rate)) + '/hr' : 'rate not set'} ·
                    {' '}{m.profile?.portfolio_count ?? 0} portfolio items
                    {m.profile?.rating_avg !== null && m.profile?.rating_avg !== undefined && ` · ${m.profile.rating_avg.toFixed(1)}★`}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-primary">{m.overall.toFixed(0)}</p>
                <p className="text-xs text-muted-foreground">overall</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <ScoreBar label="Skills" value={m.skill_fit} />
              <ScoreBar label="Portfolio" value={m.portfolio_quality} />
              <ScoreBar label="Rating" value={m.rating} />
              <ScoreBar label="Budget" value={m.budget_alignment} />
            </div>

            <div className="rounded-md bg-accent/50 p-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Why this match</p>
              <p className="mt-1">{m.reasoning}</p>
            </div>

            <div className="flex flex-wrap gap-1">
              {(m.profile?.skills ?? []).slice(0, 6).map((s) => (
                <Badge key={s} variant="secondary" className="text-xs">
                  {s}
                  {(m.profile?.badges ?? []).includes(s) && <span className="ml-1">✓</span>}
                </Badge>
              ))}
            </div>

            <Button variant="outline" size="sm" asChild>
              <Link href={`/freelancers/${m.user_id}`}>
                View profile <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary" style={{ width: `${value}%` }} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{label} · {value.toFixed(0)}</p>
    </div>
  );
}
