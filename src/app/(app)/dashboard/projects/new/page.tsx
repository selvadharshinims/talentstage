import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/session';
import { PostProjectFlow } from '@/components/projects/post-project-flow';

export default async function NewProjectPage() {
  const profile = await requireRole();
  if (profile.role === 'freelancer') redirect('/dashboard');

  return (
    <div className="container max-w-2xl py-8">
      <h1 className="text-2xl font-bold">Post a project</h1>
      <p className="text-sm text-muted-foreground">Skip ahead with our AI scoping assistant if you have a rough idea.</p>
      <div className="mt-6">
        <PostProjectFlow />
      </div>
    </div>
  );
}
