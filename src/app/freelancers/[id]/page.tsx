import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { TopNav } from '@/components/shared/nav';
import { CheckCircle2, ExternalLink, Star } from 'lucide-react';
import { formatINR } from '@/lib/utils';

export default async function FreelancerProfilePage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();

  const [{ data: user }, { data: profile }, { data: portfolio }, { data: badges }, { data: reviews }] = await Promise.all([
    supabase.from('users').select('*').eq('id', params.id).maybeSingle(),
    supabase.from('freelancer_profiles').select('*').eq('user_id', params.id).maybeSingle(),
    supabase.from('portfolio_projects').select('*').eq('user_id', params.id).order('created_at', { ascending: false }),
    supabase.from('skill_badges').select('*').eq('user_id', params.id),
    supabase.from('reviews').select('*').eq('reviewee_id', params.id).order('created_at', { ascending: false }).limit(5),
  ]);

  if (!user) notFound();

  const ratingAvg =
    reviews && reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : null;

  return (
    <div className="min-h-screen">
      <TopNav />
      <div className="container max-w-4xl py-8 space-y-6">
        <div className="flex items-start gap-4">
          <Avatar className="h-20 w-20">
            <AvatarImage src={user.avatar_url ?? undefined} />
            <AvatarFallback>{user.name?.slice(0, 2).toUpperCase() ?? '??'}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{user.name ?? 'Unnamed'}</h1>
              {user.verified && (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified
                </Badge>
              )}
            </div>
            {ratingAvg !== null && (
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                {ratingAvg.toFixed(1)} · {reviews!.length} review{reviews!.length === 1 ? '' : 's'}
              </p>
            )}
            {profile?.hourly_rate && (
              <p className="text-sm font-mono text-muted-foreground">{formatINR(Number(profile.hourly_rate))}/hr</p>
            )}
          </div>
        </div>

        {profile?.bio && (
          <Card>
            <CardContent className="p-6">
              <p className="whitespace-pre-wrap text-sm">{profile.bio}</p>
            </CardContent>
          </Card>
        )}

        {profile?.skills && profile.skills.length > 0 && (
          <section>
            <h2 className="mb-2 text-lg font-semibold">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((s: string) => (
                <Badge key={s} variant="secondary">
                  {s}
                  {badges?.some((b) => b.skill === s) && <CheckCircle2 className="ml-1 h-3 w-3 text-emerald-600" />}
                </Badge>
              ))}
            </div>
          </section>
        )}

        {portfolio && portfolio.length > 0 && (
          <section>
            <h2 className="mb-2 text-lg font-semibold">Portfolio</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {portfolio.map((p) => (
                <Card key={p.id}>
                  <CardContent className="p-4 space-y-2">
                    <h3 className="font-semibold">{p.title}</h3>
                    {p.description && <p className="text-sm text-muted-foreground line-clamp-3">{p.description}</p>}
                    <div className="flex flex-wrap gap-1">
                      {p.tech_stack.slice(0, 5).map((t: string) => (
                        <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
                      ))}
                    </div>
                    {p.live_link && (
                      <a href={p.live_link} target="_blank" rel="noopener" className="inline-flex items-center text-sm text-primary hover:underline">
                        <ExternalLink className="mr-1 h-3 w-3" />
                        View
                      </a>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {reviews && reviews.length > 0 && (
          <section>
            <h2 className="mb-2 text-lg font-semibold">Recent reviews</h2>
            <div className="space-y-2">
              {reviews.map((r) => (
                <Card key={r.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-1 text-sm">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${i < r.rating ? 'fill-amber-500 text-amber-500' : 'text-muted'}`}
                        />
                      ))}
                    </div>
                    {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
