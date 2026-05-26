import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ProfileWizard } from '@/components/auth/profile-wizard';

export default async function OnboardingProfilePage() {
  const profile = await requireRole();
  if (profile.role === 'client') redirect('/dashboard');

  const supabase = createSupabaseServerClient();
  const { data: fp } = await supabase
    .from('freelancer_profiles')
    .select('*')
    .eq('user_id', profile.id)
    .maybeSingle();

  return (
    <div className="container max-w-2xl py-12">
      <h1 className="text-2xl font-bold">Build your profile</h1>
      <p className="text-muted-foreground">Complete the basics so clients can find and trust you.</p>
      <div className="mt-8">
        <ProfileWizard initial={fp ?? null} />
      </div>
    </div>
  );
}
