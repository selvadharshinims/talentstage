import { requireRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PortfolioManager } from '@/components/portfolio/portfolio-manager';
import { redirect } from 'next/navigation';

export default async function PortfolioPage() {
  const profile = await requireRole();
  if (profile.role === 'client') redirect('/dashboard');

  const supabase = createSupabaseServerClient();
  const { data: projects } = await supabase
    .from('portfolio_projects')
    .select('*')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false });

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold">Portfolio</h1>
      <p className="text-sm text-muted-foreground">Showcase your best work. Live links and case studies score higher.</p>
      <div className="mt-6">
        <PortfolioManager initial={projects ?? []} />
      </div>
    </div>
  );
}
