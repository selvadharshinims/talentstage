'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { Plus, CheckCircle2, Clock, Upload } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatINR, commissionBreakdown } from '@/lib/utils';
import type { MilestoneRow, MilestoneStatus } from '@/types/database';

interface Contract {
  id: string;
  agreed_amount: number;
  status: string;
  projects: { id: string; title: string } | null;
  freelancer: { id: string; name: string | null } | null;
  client: { id: string; name: string | null } | null;
}

const STATUS_COLORS: Record<MilestoneStatus, 'secondary' | 'warning' | 'success' | 'default'> = {
  pending: 'secondary',
  submitted: 'warning',
  approved: 'default',
  paid: 'success',
};

export function ContractDetailView({
  contract,
  milestones,
  role,
}: {
  contract: Contract;
  milestones: MilestoneRow[];
  role: 'client' | 'freelancer';
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mAmount, setMAmount] = useState('');

  const [submitOpen, setSubmitOpen] = useState<string | null>(null);
  const [deliverableUrl, setDeliverableUrl] = useState('');

  const [busy, setBusy] = useState<string | null>(null);

  async function createMilestone() {
    setBusy('add');
    const res = await fetch('/api/milestones', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ contract_id: contract.id, title: mTitle, amount: Number(mAmount) }),
    });
    setBusy(null);
    if (!res.ok) {
      toast.error('Could not create milestone');
      return;
    }
    setMTitle('');
    setMAmount('');
    setAddOpen(false);
    router.refresh();
  }

  async function submitMilestone(id: string) {
    if (!deliverableUrl) return;
    setBusy(id);
    const res = await fetch(`/api/milestones/${id}/submit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ deliverable_urls: [deliverableUrl] }),
    });
    setBusy(null);
    if (!res.ok) {
      toast.error('Submit failed');
      return;
    }
    setSubmitOpen(null);
    setDeliverableUrl('');
    toast.success('Deliverable submitted');
    router.refresh();
  }

  async function approveMilestone(id: string) {
    if (!confirm('Approve and pay this milestone? This will trigger a sandbox payout.')) return;
    setBusy(id);
    const res = await fetch(`/api/milestones/${id}/approve`, { method: 'POST' });
    setBusy(null);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error ?? 'Approval failed');
      return;
    }
    const data = await res.json();
    toast.success(`Paid out ${formatINR(data.net_amount)} (after ${formatINR(data.commission)} platform fee).`);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Total contract value</span>
            <span className="font-mono">{formatINR(Number(contract.agreed_amount))}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {role === 'client' ? `Working with: ${contract.freelancer?.name}` : `Client: ${contract.client?.name}`}
          </p>
        </CardContent>
      </Card>

      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Milestones</h2>
        {(milestones.length === 0 || milestones.every((m) => m.status === 'paid')) && (
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="mr-1 h-3 w-3" />
            Add milestone
          </Button>
        )}
      </div>

      {milestones.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No milestones yet. {role === 'client' ? 'Add the first one to kick off work.' : 'Wait for the client to add a milestone.'}
          </CardContent>
        </Card>
      )}

      {milestones.map((m) => {
        const breakdown = commissionBreakdown(Number(m.amount));
        return (
          <Card key={m.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{m.title}</p>
                  <p className="text-sm font-mono text-muted-foreground">{formatINR(Number(m.amount))}</p>
                  <p className="text-xs text-muted-foreground">
                    To freelancer: {formatINR(breakdown.net)} · platform fee: {formatINR(breakdown.commission)}
                  </p>
                </div>
                <Badge variant={STATUS_COLORS[m.status as MilestoneStatus]}>
                  {m.status === 'paid' && <CheckCircle2 className="mr-1 h-3 w-3" />}
                  {m.status === 'submitted' && <Clock className="mr-1 h-3 w-3" />}
                  {m.status}
                </Badge>
              </div>

              {m.deliverable_urls.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Deliverables:</p>
                  {m.deliverable_urls.map((url) => (
                    <a key={url} href={url} target="_blank" rel="noopener" className="block text-sm text-primary hover:underline">
                      {url}
                    </a>
                  ))}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                {role === 'freelancer' && m.status === 'pending' && (
                  <Button size="sm" onClick={() => setSubmitOpen(m.id)} disabled={busy === m.id}>
                    <Upload className="mr-1 h-3 w-3" />
                    Submit deliverable
                  </Button>
                )}
                {role === 'client' && m.status === 'submitted' && (
                  <Button size="sm" onClick={() => approveMilestone(m.id)} disabled={busy === m.id}>
                    {busy === m.id ? 'Processing payout…' : 'Approve & pay'}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {contract.status === 'completed' && (
        <Card className="border-emerald-500 bg-emerald-50">
          <CardContent className="p-4 text-center space-y-2">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
            <p className="font-semibold">Contract completed</p>
            <Button asChild size="sm">
              <Link href={`/dashboard/contracts/${contract.id}/review`}>Leave a review</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Add milestone dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add milestone</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Amount (INR)</Label>
              <Input type="number" value={mAmount} onChange={(e) => setMAmount(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={createMilestone} disabled={!mTitle || !mAmount || busy === 'add'}>
              {busy === 'add' ? 'Adding…' : 'Add'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Submit deliverable dialog */}
      <Dialog open={!!submitOpen} onOpenChange={(o) => !o && setSubmitOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Submit deliverable</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>Deliverable URL (link to demo, repo, file…)</Label>
            <Input value={deliverableUrl} onChange={(e) => setDeliverableUrl(e.target.value)} placeholder="https://…" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSubmitOpen(null)}>Cancel</Button>
            <Button onClick={() => submitOpen && submitMilestone(submitOpen)} disabled={!deliverableUrl || !!busy}>
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
