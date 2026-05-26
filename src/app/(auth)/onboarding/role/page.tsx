import { redirect } from 'next/navigation';
import { requireProfile } from '@/lib/auth/session';
import { RoleChooser } from '@/components/auth/role-chooser';

export default async function RoleChooserPage() {
  const profile = await requireProfile();
  if (profile.role) redirect('/dashboard');

  return (
    <div className="space-y-2 text-center">
      <h1 className="text-2xl font-bold">Pick your role</h1>
      <p className="text-sm text-muted-foreground">You can switch later in settings.</p>
      <RoleChooser />
    </div>
  );
}
