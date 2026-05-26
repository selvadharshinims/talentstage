'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { searchSkills } from '@/lib/skill-taxonomy';
import { X } from 'lucide-react';
import type { FreelancerProfileRow, Availability } from '@/types/database';

const STEPS = ['Bio & rate', 'Skills', 'Done'] as const;

export function ProfileWizard({ initial }: { initial: FreelancerProfileRow | null }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [bio, setBio] = useState(initial?.bio ?? '');
  const [rate, setRate] = useState(initial?.hourly_rate?.toString() ?? '');
  const [availability, setAvailability] = useState<Availability>(initial?.availability ?? 'project');
  const [skills, setSkills] = useState<string[]>(initial?.skills ?? []);
  const [skillQuery, setSkillQuery] = useState('');
  const [saving, setSaving] = useState(false);

  const suggestions = searchSkills(skillQuery).filter((s) => !skills.includes(s));

  function addSkill(s: string) {
    if (!skills.includes(s) && skills.length < 20) setSkills([...skills, s]);
    setSkillQuery('');
  }

  async function save() {
    setSaving(true);
    const res = await fetch('/api/freelancers/me', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        bio,
        hourly_rate: rate ? Number(rate) : undefined,
        availability,
        skills,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error ?? 'Save failed');
      return false;
    }
    return true;
  }

  async function onNext() {
    if (step === 0 && (bio.length < 50 || !rate)) {
      toast.error('Add a bio (50+ chars) and an hourly rate.');
      return;
    }
    if (step === 1 && skills.length < 3) {
      toast.error('Pick at least 3 skills.');
      return;
    }
    const ok = await save();
    if (!ok) return;
    if (step < STEPS.length - 1) setStep(step + 1);
    else {
      router.push('/dashboard');
      router.refresh();
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Step {step + 1}: {STEPS[step]}</CardTitle>
        <Progress value={((step + 1) / STEPS.length) * 100} className="mt-2" />
      </CardHeader>
      <CardContent className="space-y-4">
        {step === 0 && (
          <>
            <div className="space-y-2">
              <Label htmlFor="bio">Bio (50–1000 chars, include measurable outcomes)</Label>
              <Textarea id="bio" value={bio} rows={5} onChange={(e) => setBio(e.target.value)} />
              <p className="text-xs text-muted-foreground">{bio.length}/1000</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rate">Hourly rate (INR)</Label>
                <Input id="rate" type="number" value={rate} onChange={(e) => setRate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Availability</Label>
                <Select value={availability} onValueChange={(v) => setAvailability(v as Availability)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full_time">Full time</SelectItem>
                    <SelectItem value="part_time">Part time</SelectItem>
                    <SelectItem value="project">Project-based</SelectItem>
                    <SelectItem value="unavailable">Currently unavailable</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <Label>Skills (pick 3+)</Label>
            <Input
              placeholder="Type to search…"
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
            />
            {suggestions.length > 0 && (
              <div className="rounded-md border p-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addSkill(s)}
                    className="block w-full rounded px-2 py-1 text-left text-sm hover:bg-accent"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <Badge key={s} variant="secondary" className="gap-1">
                  {s}
                  <button onClick={() => setSkills(skills.filter((x) => x !== s))}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <div className="space-y-2 py-6 text-center">
            <p className="text-lg font-semibold">You're all set!</p>
            <p className="text-sm text-muted-foreground">
              Add portfolio projects + take skill tests to boost your completeness score.
            </p>
          </div>
        )}

        <div className="flex justify-between pt-4">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
            Back
          </Button>
          <Button onClick={onNext} disabled={saving}>
            {saving ? 'Saving…' : step === STEPS.length - 1 ? 'Go to dashboard' : 'Continue'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
