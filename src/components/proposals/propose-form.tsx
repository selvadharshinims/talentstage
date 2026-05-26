'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ProposalDraftReviewResult } from '@/lib/validations/proposals';

interface ProjectLite {
  id: string;
  title: string;
  budget_min: number | null;
  budget_max: number | null;
}

export function ProposeForm({ project }: { project: ProjectLite }) {
  const router = useRouter();
  const [bid, setBid] = useState('');
  const [days, setDays] = useState('');
  const [cover, setCover] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiReview, setAiReview] = useState<ProposalDraftReviewResult | null>(null);

  async function nudge() {
    if (!bid || !days || cover.length < 30) {
      toast.error('Fill in bid, timeline, and at least 30 chars of cover message first.');
      return;
    }
    setReviewing(true);
    const res = await fetch('/api/proposals/draft/review', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        project_id: project.id,
        bid_amount: Number(bid),
        timeline_days: Number(days),
        cover_message: cover,
      }),
    });
    setReviewing(false);
    if (!res.ok) {
      toast.error('AI nudge failed');
      return;
    }
    const { review } = await res.json();
    setAiReview(review);
  }

  async function submit() {
    if (!bid || !days || cover.length < 50) {
      toast.error('Cover message must be at least 50 chars.');
      return;
    }
    setSubmitting(true);
    const res = await fetch('/api/proposals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        project_id: project.id,
        bid_amount: Number(bid),
        timeline_days: Number(days),
        cover_message: cover,
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error ?? 'Submit failed');
      return;
    }
    toast.success('Proposal submitted!');
    router.push(`/projects/${project.id}`);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="bid">Your bid (INR)</Label>
          <Input id="bid" type="number" value={bid} onChange={(e) => setBid(e.target.value)} />
          {project.budget_min !== null && project.budget_max !== null && (
            <p className="text-xs text-muted-foreground">
              Client's range: ₹{project.budget_min} – ₹{project.budget_max}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="days">Timeline (days)</Label>
          <Input id="days" type="number" value={days} onChange={(e) => setDays(e.target.value)} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="cover">Cover message</Label>
        <Textarea id="cover" rows={8} value={cover} onChange={(e) => setCover(e.target.value)} />
        <p className="text-xs text-muted-foreground">{cover.length}/2000 · Be specific. Reference the brief. Avoid generic openers.</p>
      </div>

      {aiReview && (
        <Card className="border-primary/40 bg-primary/5">
          <CardContent className="p-4 space-y-2">
            <p className="flex items-center gap-1 text-sm font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              AI nudges (before submitting)
            </p>
            {aiReview.warnings.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-destructive">Warnings:</p>
                <ul className="ml-4 list-disc text-sm">
                  {aiReview.warnings.map((w, i) => (<li key={i}>{w}</li>))}
                </ul>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold">Suggestions:</p>
              <ul className="ml-4 list-disc text-sm">
                {aiReview.suggestions.map((s, i) => (<li key={i}>{s}</li>))}
              </ul>
            </div>
            {aiReview.improved_cover_message && (
              <details className="text-sm">
                <summary className="cursor-pointer font-semibold">View AI-rewritten version</summary>
                <Textarea
                  className="mt-2"
                  rows={6}
                  defaultValue={aiReview.improved_cover_message}
                  onChange={(e) => setCover(e.target.value)}
                />
                <Button
                  size="sm"
                  className="mt-2"
                  variant="outline"
                  onClick={() => setCover(aiReview.improved_cover_message!)}
                  type="button"
                >
                  Use this version
                </Button>
              </details>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2 pt-4">
        <Button variant="outline" onClick={nudge} disabled={reviewing}>
          <Sparkles className="mr-1 h-4 w-4" />
          {reviewing ? 'AI thinking…' : 'Get AI nudges'}
        </Button>
        <Button onClick={submit} disabled={submitting} className="flex-1">
          {submitting ? 'Submitting…' : 'Submit proposal'}
        </Button>
      </div>
    </div>
  );
}
