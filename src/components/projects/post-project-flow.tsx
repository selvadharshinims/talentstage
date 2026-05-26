'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { searchSkills } from '@/lib/skill-taxonomy';
import { X } from 'lucide-react';
import type { ProjectType } from '@/types/database';
import type { ScopingAssistantResult } from '@/lib/validations/projects';

type Step = 'choose' | 'scoping' | 'form';

export function PostProjectFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('choose');
  const [scopingIdea, setScopingIdea] = useState('');
  const [scoping, setScoping] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillQuery, setSkillQuery] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [type, setType] = useState<ProjectType>('fixed');
  const [submitting, setSubmitting] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const skillSuggestions = searchSkills(skillQuery).filter((s) => !skills.includes(s));

  async function runScoping() {
    setScoping(true);
    const res = await fetch('/api/projects/scope', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ raw_idea: scopingIdea }),
    });
    setScoping(false);
    if (!res.ok) {
      toast.error('Scoping failed');
      return;
    }
    const { brief } = (await res.json()) as { brief: ScopingAssistantResult };
    setTitle(brief.title);
    setDescription(brief.description + '\n\nDeliverables:\n' + brief.deliverables.map((d) => `- ${d}`).join('\n'));
    setSkills(brief.required_skills);
    setBudgetMin(String(brief.budget_range_min));
    setBudgetMax(String(brief.budget_range_max));
    setStep('form');
  }

  async function suggestBudget() {
    if (!title || description.length < 20 || skills.length === 0) {
      toast.error('Fill title, description (20+ chars), and skills first.');
      return;
    }
    setSuggesting(true);
    const res = await fetch('/api/projects/suggest-budget', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title, description, required_skills: skills, type }),
    });
    setSuggesting(false);
    if (!res.ok) {
      toast.error('Could not get suggestion');
      return;
    }
    const { suggestion } = await res.json();
    setBudgetMin(String(suggestion.budget_range_min));
    setBudgetMax(String(suggestion.budget_range_max));
    toast.success(`AI: ${suggestion.reasoning}`);
  }

  async function submit() {
    setSubmitting(true);
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        required_skills: skills,
        budget_min: Number(budgetMin),
        budget_max: Number(budgetMax),
        type,
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error ?? 'Submit failed');
      return;
    }
    const { project } = await res.json();
    toast.success('Project posted!');
    router.push(`/projects/${project.id}`);
    router.refresh();
  }

  if (step === 'choose') {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="cursor-pointer hover:bg-accent" onClick={() => setStep('form')}>
          <CardHeader>
            <CardTitle>I know what I want</CardTitle>
            <CardDescription>Fill out the form directly.</CardDescription>
          </CardHeader>
        </Card>
        <Card className="cursor-pointer border-primary/40 hover:bg-accent" onClick={() => setStep('scoping')}>
          <CardHeader>
            <CardTitle className="flex items-center gap-1">
              <Sparkles className="h-4 w-4 text-primary" />
              I have a vague idea
            </CardTitle>
            <CardDescription>AI turns it into a structured brief.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (step === 'scoping') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Describe what you need</CardTitle>
          <CardDescription>In your own words. Don't worry about format.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            rows={6}
            placeholder="e.g. I need a website for my bakery — something modern, with online ordering and a gallery."
            value={scopingIdea}
            onChange={(e) => setScopingIdea(e.target.value)}
          />
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setStep('choose')}>Back</Button>
            <Button className="flex-1" disabled={scoping || scopingIdea.length < 20} onClick={runScoping}>
              {scoping ? 'AI scoping…' : 'Generate brief'}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="space-y-2">
          <Label>Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea rows={8} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Required skills</Label>
          <Input value={skillQuery} onChange={(e) => setSkillQuery(e.target.value)} placeholder="Type to search…" />
          {skillSuggestions.length > 0 && (
            <div className="rounded-md border p-2 max-h-40 overflow-y-auto">
              {skillSuggestions.map((s) => (
                <button key={s} type="button" onClick={() => { setSkills([...skills, s]); setSkillQuery(''); }} className="block w-full rounded px-2 py-1 text-left text-sm hover:bg-accent">
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            {skills.map((s) => (
              <Badge key={s} variant="secondary" className="gap-1">
                {s}
                <button onClick={() => setSkills(skills.filter((x) => x !== s))}><X className="h-3 w-3" /></button>
              </Badge>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-2">
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as ProjectType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="fixed">Fixed</SelectItem>
                <SelectItem value="hourly">Hourly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Budget min (INR)</Label>
            <Input type="number" value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Budget max (INR)</Label>
            <Input type="number" value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} />
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={suggestBudget} disabled={suggesting} type="button">
          <Sparkles className="mr-1 h-3 w-3" />
          {suggesting ? 'Thinking…' : 'AI: suggest budget'}
        </Button>

        <div className="flex gap-2 pt-4">
          <Button variant="ghost" onClick={() => setStep('choose')}>Back</Button>
          <Button onClick={submit} disabled={submitting || !title || description.length < 50 || skills.length === 0 || !budgetMin || !budgetMax} className="flex-1">
            {submitting ? 'Posting…' : 'Post project'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
