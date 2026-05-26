import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { runSmartMatch, type MatchCandidate } from '@/lib/ai/prompts/smart-match';

type JoinedUser = { name: string | null } | { name: string | null }[] | null;
function pickName(u: JoinedUser): string | null {
  if (!u) return null;
  if (Array.isArray(u)) return u[0]?.name ?? null;
  return u.name ?? null;
}

export async function POST(_req: Request, ctx: { params: { id: string } }) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', ctx.params.id)
    .maybeSingle();
  if (!project) return apiError('not_found', 404);
  if (project.client_id !== user.id) return apiError('forbidden', 403);

  // Stage 1: SQL pre-filter — candidates with skill overlap, not the client himself.
  const { data: profiles } = await supabase
    .from('freelancer_profiles')
    .select('user_id, bio, hourly_rate, skills, users:user_id(name)')
    .overlaps('skills', project.required_skills)
    .neq('user_id', user.id)
    .limit(20);

  if (!profiles || profiles.length === 0) {
    return NextResponse.json({ matches: [], fallback: false });
  }

  // Fetch supporting stats per candidate
  const userIds = profiles.map((p) => p.user_id);
  const [{ data: badges }, { data: portfolioCounts }, { data: reviews }, { data: contracts }] = await Promise.all([
    supabase.from('skill_badges').select('user_id, skill').in('user_id', userIds),
    supabase.from('portfolio_projects').select('user_id').in('user_id', userIds),
    supabase.from('reviews').select('reviewee_id, rating').in('reviewee_id', userIds),
    supabase.from('contracts').select('freelancer_id').in('freelancer_id', userIds).eq('status', 'completed'),
  ]);

  const portfolioCountByUser = new Map<string, number>();
  (portfolioCounts ?? []).forEach((r) => {
    portfolioCountByUser.set(r.user_id, (portfolioCountByUser.get(r.user_id) ?? 0) + 1);
  });
  const reviewsByUser = new Map<string, number[]>();
  (reviews ?? []).forEach((r) => {
    const arr = reviewsByUser.get(r.reviewee_id) ?? [];
    arr.push(r.rating);
    reviewsByUser.set(r.reviewee_id, arr);
  });
  const contractsByUser = new Map<string, number>();
  (contracts ?? []).forEach((c) => {
    contractsByUser.set(c.freelancer_id, (contractsByUser.get(c.freelancer_id) ?? 0) + 1);
  });
  const badgesByUser = new Map<string, string[]>();
  (badges ?? []).forEach((b) => {
    const arr = badgesByUser.get(b.user_id) ?? [];
    arr.push(b.skill);
    badgesByUser.set(b.user_id, arr);
  });

  const candidates: MatchCandidate[] = profiles.map((p) => {
    const ratings = reviewsByUser.get(p.user_id) ?? [];
    const ratingAvg = ratings.length ? ratings.reduce((s, r) => s + r, 0) / ratings.length : null;
    return {
      user_id: p.user_id,
      name: pickName(p.users as JoinedUser),
      skills: p.skills,
      bio: p.bio,
      hourly_rate: p.hourly_rate,
      rating_avg: ratingAvg,
      completed_contracts: contractsByUser.get(p.user_id) ?? 0,
      badges: badgesByUser.get(p.user_id) ?? [],
      portfolio_count: portfolioCountByUser.get(p.user_id) ?? 0,
    };
  });

  const { result, fallback } = await runSmartMatch({
    project: {
      title: project.title,
      description: project.description,
      required_skills: project.required_skills,
      budget_min: project.budget_min,
      budget_max: project.budget_max,
      type: project.type,
    },
    candidates,
  });

  // Take top 5 with reasoning
  const top5 = result.ranked.slice(0, 5);
  // Hydrate with profile data for UI
  const profilesById = new Map(candidates.map((c) => [c.user_id, c]));
  const matches = top5.map((r) => ({ ...r, profile: profilesById.get(r.user_id) ?? null }));

  return NextResponse.json({ matches, fallback });
}
