import Link from 'next/link';
import { ArrowRight, Sparkles, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  return (
    <main className="container mx-auto flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="max-w-3xl text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          AI-powered hiring marketplace
        </div>
        <h1 className="text-5xl font-bold tracking-tight md:text-6xl">
          Hire in <span className="text-primary">14 minutes</span>,
          <br />
          not 14 days.
        </h1>
        <p className="mt-6 text-lg text-muted-foreground">
          TalentStage uses Claude to match clients with vetted freelancers, score proposals, verify
          skills, and scope projects — replacing every step where humans filter badly.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" asChild>
            <Link href="/signup">
              Get started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/projects">Browse projects</Link>
          </Button>
        </div>
      </div>

      <div className="mt-24 grid w-full max-w-5xl gap-6 md:grid-cols-3">
        <FeatureCard
          icon={<Zap className="h-5 w-5 text-primary" />}
          title="Smart Match"
          body="Claude ranks the top 5 freelancers for your project — with reasoning."
        />
        <FeatureCard
          icon={<ShieldCheck className="h-5 w-5 text-primary" />}
          title="AI-graded skills"
          body="Verified badges from AI-generated, AI-graded tests. No bluffing."
        />
        <FeatureCard
          icon={<Sparkles className="h-5 w-5 text-primary" />}
          title="Proposal scoring"
          body="Every proposal scored on relevance, clarity, and value-for-money."
        />
      </div>
    </main>
  );
}

function FeatureCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-lg border bg-card p-6 text-left shadow-sm">
      <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
        {icon}
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
