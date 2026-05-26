'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatINR } from '@/lib/utils';
import type { ProposalAiScore } from '@/lib/validations/proposals';

interface Row {
  id: string;
  bid_amount: number;
  timeline_days: number;
  cover_message: string;
  ai_score: ProposalAiScore | null;
  status: string;
  created_at: string;
  freelancer: { id: string; name: string | null; avatar_url: string | null; verified: boolean; completeness_score: number } | null;
}

export function ProposalReviewTable({
  projectId,
  proposals,
  projectStatus,
}: {
  projectId: string;
  proposals: Row[];
  projectStatus: string;
}) {
  const router = useRouter();
  const [shortlist, setShortlist] = useState(false);
  const [accepting, setAccepting] = useState<string | null>(null);

  const sorted = useMemo(() => {
    return [...proposals].sort((a, b) => (b.ai_score?.overall_score ?? 0) - (a.ai_score?.overall_score ?? 0));
  }, [proposals]);
  const visible = shortlist ? sorted.slice(0, 3) : sorted;

  async function accept(id: string) {
    if (!confirm('Accept this proposal? Other pending proposals will be rejected and a contract will be created.')) return;
    setAccepting(id);
    const res = await fetch(`/api/proposals/${id}/accept`, { method: 'POST' });
    setAccepting(null);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error ?? 'Accept failed');
      return;
    }
    const { contract_id } = await res.json();
    toast.success('Proposal accepted. Contract created.');
    router.push(`/dashboard/contracts/${contract_id}`);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <Button variant={shortlist ? 'default' : 'outline'} size="sm" onClick={() => setShortlist(!shortlist)}>
          <Sparkles className="mr-1 h-3 w-3" />
          {shortlist ? 'AI Shortlist: ON (top 3)' : 'AI Shortlist'}
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/projects/${projectId}/matches`}>Run Smart Match instead</Link>
        </Button>
      </div>

      {visible.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No proposals yet.
          </CardContent>
        </Card>
      )}

      {visible.map((p) => (
        <Card key={p.id}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Avatar>
                  <AvatarImage src={p.freelancer?.avatar_url ?? undefined} />
                  <AvatarFallback>{p.freelancer?.name?.slice(0, 2).toUpperCase() ?? '??'}</AvatarFallback>
                </Avatar>
                <div>
                  <Link href={`/freelancers/${p.freelancer?.id}`} className="font-semibold hover:underline">
                    {p.freelancer?.name ?? 'Unnamed'}
                  </Link>
                  {p.freelancer?.verified && <CheckCircle2 className="ml-1 inline h-3 w-3 text-emerald-600" />}
                  <p className="text-xs text-muted-foreground">Completeness: {p.freelancer?.completeness_score ?? 0}/100</p>
                </div>
              </div>
              <div className="text-right space-y-1">
                <p className="font-mono">{formatINR(Number(p.bid_amount))}</p>
                <p className="text-xs text-muted-foreground">{p.timeline_days} days</p>
              </div>
            </div>

            {p.ai_score && (
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">Relevance {p.ai_score.relevance_score.toFixed(1)}</Badge>
                <Badge variant="secondary">Clarity {p.ai_score.clarity_score.toFixed(1)}</Badge>
                <Badge variant="secondary">Value {p.ai_score.value_score.toFixed(1)}</Badge>
                <Badge>Overall {p.ai_score.overall_score.toFixed(1)}</Badge>
              </div>
            )}

            {p.ai_score?.highlight && (
              <p className="text-sm italic text-muted-foreground">"{p.ai_score.highlight}"</p>
            )}

            {p.ai_score?.red_flags && p.ai_score.red_flags.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-destructive">Red flags:</p>
                <ul className="ml-4 list-disc text-xs text-destructive">
                  {p.ai_score.red_flags.map((f, i) => (<li key={i}>{f}</li>))}
                </ul>
              </div>
            )}

            <p className="line-clamp-3 text-sm">{p.cover_message}</p>

            <div className="flex items-center gap-2 pt-2">
              <Badge variant="outline">{p.status}</Badge>
              {projectStatus === 'open' && p.status === 'pending' && (
                <Button size="sm" onClick={() => accept(p.id)} disabled={accepting === p.id}>
                  {accepting === p.id ? 'Accepting…' : 'Accept'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
