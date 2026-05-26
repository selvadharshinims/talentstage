import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { EarningsChart } from '@/components/dashboard/earnings-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatINR } from '@/lib/utils';

export default async function EarningsPage() {
  const profile = await requireRole();
  if (profile.role === 'client') redirect('/dashboard');

  const supabase = createSupabaseServerClient();
  const { data: txns } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', profile.id)
    .eq('type', 'payout')
    .order('created_at', { ascending: true });

  const total = (txns ?? []).reduce((s, t) => s + Number(t.net_amount), 0);
  const totalCommission = (txns ?? []).reduce((s, t) => s + Number(t.commission), 0);
  const totalGross = (txns ?? []).reduce((s, t) => s + Number(t.amount), 0);

  return (
    <div className="container max-w-4xl py-8 space-y-6">
      <h1 className="text-2xl font-bold">Earnings</h1>
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total earned (net)</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{formatINR(total)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Gross billed</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{formatINR(totalGross)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Platform fees (10%)</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-muted-foreground">{formatINR(totalCommission)}</p></CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Over time</CardTitle></CardHeader>
        <CardContent>
          <EarningsChart data={(txns ?? []).map((t) => ({ date: t.created_at, net: Number(t.net_amount), gross: Number(t.amount) }))} />
        </CardContent>
      </Card>
    </div>
  );
}
