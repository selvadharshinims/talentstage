import { requireRole } from '@/lib/auth/session';
import { TopNav } from '@/components/shared/nav';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireRole();
  return (
    <div className="min-h-screen flex flex-col">
      <TopNav />
      <main className="flex-1">{children}</main>
    </div>
  );
}
