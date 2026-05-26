'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Briefcase, Search, Layers } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const ROLES = [
  { id: 'freelancer', title: 'I want to find work', icon: Briefcase, desc: 'Build a portfolio, take skill tests, submit proposals.' },
  { id: 'client', title: 'I want to hire', icon: Search, desc: 'Post projects, get AI-matched freelancers, hire fast.' },
  { id: 'both', title: 'I do both', icon: Layers, desc: 'Switch between freelancer and client modes anytime.' },
] as const;

export function RoleChooser() {
  const router = useRouter();
  const [picked, setPicked] = useState<(typeof ROLES)[number]['id'] | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onContinue() {
    if (!picked) return;
    setSubmitting(true);
    const res = await fetch('/api/auth/role', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ role: picked }),
    });
    setSubmitting(false);
    if (!res.ok) {
      toast.error('Could not save role');
      return;
    }
    if (picked === 'freelancer' || picked === 'both') router.push('/onboarding/profile');
    else router.push('/dashboard');
    router.refresh();
  }

  return (
    <div className="mt-6 space-y-3">
      {ROLES.map((r) => (
        <Card
          key={r.id}
          onClick={() => setPicked(r.id)}
          className={cn(
            'cursor-pointer p-4 transition-colors hover:bg-accent',
            picked === r.id && 'border-primary bg-accent',
          )}
        >
          <div className="flex items-start gap-4 text-left">
            <div className="rounded-md bg-primary/10 p-2">
              <r.icon className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-semibold">{r.title}</p>
              <p className="text-sm text-muted-foreground">{r.desc}</p>
            </div>
          </div>
        </Card>
      ))}
      <Button className="w-full" disabled={!picked || submitting} onClick={onContinue}>
        {submitting ? 'Saving…' : 'Continue'}
      </Button>
    </div>
  );
}
