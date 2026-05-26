/**
 * Demo seed script.
 *
 * Run AFTER `supabase db reset`:
 *   npm run seed
 *
 * Uses the service-role key to create auth users + populate the public schema.
 * Skips if data already exists.
 */
import { createClient } from '@supabase/supabase-js';
import { config as dotenv } from 'dotenv';
import path from 'path';

// Load .env.local first (Next.js convention), then fall back to .env.
dotenv({ path: path.resolve(process.cwd(), '.env.local') });
dotenv({ path: path.resolve(process.cwd(), '.env') });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const admin = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const PASSWORD = 'TalentStage123!';

interface SeedUser {
  email: string;
  name: string;
  role: 'freelancer' | 'client';
  bio?: string;
  hourly_rate?: number;
  skills?: string[];
  portfolio?: Array<{ title: string; description: string; tech_stack: string[]; live_link?: string }>;
}

const FREELANCERS: SeedUser[] = [
  {
    email: 'priya.dev@example.com',
    name: 'Priya Sharma',
    role: 'freelancer',
    bio: 'Full-stack engineer with 6 years building production React/Next.js apps. Shipped 12 SaaS products from zero to first revenue. Reduced page load by 60% on a checkout flow that moved ₹2Cr+/year.',
    hourly_rate: 2500,
    skills: ['React', 'Next.js', 'TypeScript', 'Node.js', 'PostgreSQL', 'Supabase'],
    portfolio: [
      { title: 'EcomCheckout — 60% faster', description: 'Rebuilt the checkout flow for an Indian fashion brand. Conversion up 18%.', tech_stack: ['Next.js', 'Stripe', 'PostgreSQL'], live_link: 'https://example.com/p1' },
      { title: 'CRM for 200-seat sales team', description: 'Custom CRM with realtime call logs and Slack alerts.', tech_stack: ['React', 'Supabase', 'WebSockets'] },
    ],
  },
  {
    email: 'rohan.design@example.com',
    name: 'Rohan Mehra',
    role: 'freelancer',
    bio: 'Product designer focused on B2B SaaS. I do design systems, dashboards, and onboarding flows. Worked with 3 YC companies pre-Demo Day.',
    hourly_rate: 1800,
    skills: ['UI Design', 'UX Research', 'Figma', 'Design Systems', 'Prototyping'],
    portfolio: [
      { title: 'Acme Analytics dashboard', description: 'Redesigned the core analytics dashboard. 40% lift in time-on-page.', tech_stack: ['Figma'], live_link: 'https://example.com/p2' },
      { title: 'Design system for a fintech', description: '120-component design system + Storybook docs.', tech_stack: ['Figma', 'Storybook'] },
    ],
  },
  {
    email: 'arjun.video@example.com',
    name: 'Arjun Kapoor',
    role: 'freelancer',
    bio: 'Video editor for tech founders and SaaS marketing teams. 200+ YouTube videos. Specialize in tight, punchy explainers under 90s.',
    hourly_rate: 1200,
    skills: ['Video Editing', 'Premiere Pro', 'DaVinci Resolve', 'Motion Design', 'After Effects'],
    portfolio: [
      { title: 'SaaS launch video — 1M views', description: '60s explainer for a YC SaaS launch. Hit YT trending.', tech_stack: ['Premiere Pro'], live_link: 'https://example.com/p3' },
    ],
  },
  {
    email: 'sneha.ml@example.com',
    name: 'Sneha Iyer',
    role: 'freelancer',
    bio: 'ML engineer specializing in NLP and LLM applications. Built RAG systems at 2 startups. Published 3 papers at ICML.',
    hourly_rate: 3500,
    skills: ['Machine Learning', 'NLP', 'Python (Pandas)', 'Python', 'Deep Learning'],
    portfolio: [
      { title: 'Legal-doc RAG for a YC startup', description: 'Built end-to-end RAG over 10M legal documents. 90% relevance@5.', tech_stack: ['Python', 'OpenAI', 'pgvector'] },
    ],
  },
  {
    email: 'aakash.writer@example.com',
    name: 'Aakash Verma',
    role: 'freelancer',
    bio: 'B2B SaaS content writer. 6 years at content agencies. Ranks #1 on Google for 40+ keywords across clients.',
    hourly_rate: 800,
    skills: ['Content Writing', 'SEO Writing', 'Copywriting', 'Technical Writing'],
    portfolio: [
      { title: 'Ranked #1 for "best CRM India"', description: '6-month SEO content strategy that took client to position 1.', tech_stack: ['SEO'], live_link: 'https://example.com/p4' },
    ],
  },
  {
    email: 'kavya.android@example.com',
    name: 'Kavya Reddy',
    role: 'freelancer',
    bio: 'Native Android developer. Shipped 8 apps to Play Store with 4.5+ ratings. Specialize in Jetpack Compose and offline-first apps.',
    hourly_rate: 2200,
    skills: ['Android Development', 'Kotlin', 'Flutter'],
    portfolio: [
      { title: 'Fintech app at 100K MAU', description: 'Built core app from scratch. 4.7★ rating.', tech_stack: ['Kotlin', 'Jetpack Compose'] },
    ],
  },
  {
    email: 'ishaan.devops@example.com',
    name: 'Ishaan Gupta',
    role: 'freelancer',
    bio: 'DevOps engineer with deep AWS + Kubernetes experience. Cut cloud costs by 40% at 3 startups. Mentor at AWS community days.',
    hourly_rate: 3000,
    skills: ['AWS', 'Kubernetes', 'Docker', 'CI/CD', 'DevOps'],
    portfolio: [
      { title: 'Cut AWS bill from ₹8L → ₹4L/mo', description: 'Migrated stateful workloads from EC2 to ECS Fargate + spot.', tech_stack: ['AWS', 'Terraform'] },
    ],
  },
  {
    email: 'ananya.brand@example.com',
    name: 'Ananya Joshi',
    role: 'freelancer',
    bio: 'Brand designer and illustrator for early-stage startups. Done full identity systems for 25+ Indian D2C brands.',
    hourly_rate: 1500,
    skills: ['Brand Identity', 'Logo Design', 'Illustration', 'Adobe Illustrator'],
    portfolio: [
      { title: 'D2C beauty brand identity', description: 'Full identity + packaging system.', tech_stack: ['Illustrator'], live_link: 'https://example.com/p5' },
    ],
  },
  {
    email: 'vikram.flutter@example.com',
    name: 'Vikram Singh',
    role: 'freelancer',
    bio: 'Flutter developer. Built cross-platform apps for delivery, fintech, and edtech. Reduced dev time by 50% vs separate native.',
    hourly_rate: 1900,
    skills: ['Flutter', 'Android Development', 'iOS Development'],
    portfolio: [
      { title: 'Edtech app for Tier-2 cities', description: 'Flutter app serving 200K students with offline-first sync.', tech_stack: ['Flutter', 'Firebase'] },
    ],
  },
  {
    email: 'nikhil.audio@example.com',
    name: 'Nikhil Bose',
    role: 'freelancer',
    bio: 'Audio engineer and music producer. 500+ podcasts edited. Mixing credits on Spotify-charted tracks.',
    hourly_rate: 900,
    skills: ['Audio Engineering', 'Podcast Editing', 'Mixing', 'Mastering'],
  },
];

const CLIENTS: SeedUser[] = [
  { email: 'meera.founder@example.com', name: 'Meera Krishnan', role: 'client' },
  { email: 'dev.ceo@example.com', name: 'Devansh Patel', role: 'client' },
  { email: 'tara.cmo@example.com', name: 'Tara Iyengar', role: 'client' },
];

interface SeedProject {
  client_email: string;
  title: string;
  description: string;
  required_skills: string[];
  budget_min: number;
  budget_max: number;
  type: 'fixed' | 'hourly';
}

const PROJECTS: SeedProject[] = [
  {
    client_email: 'meera.founder@example.com',
    title: 'Build a customer portal for our SaaS — Next.js + Supabase',
    description: 'We need a customer portal with login, invoice history, usage dashboard, and a billing page. Existing API is FastAPI. Looking for someone who has shipped multi-tenant SaaS dashboards.\n\nDeliverables:\n- Auth (Supabase Auth)\n- Invoice list + detail pages\n- Usage charts (Recharts ok)\n- Billing settings (Razorpay integration)\n- Responsive on mobile',
    required_skills: ['Next.js', 'React', 'TypeScript', 'Supabase'],
    budget_min: 80000,
    budget_max: 150000,
    type: 'fixed',
  },
  {
    client_email: 'dev.ceo@example.com',
    title: 'Brand identity for a D2C tea startup',
    description: 'New tea brand launching this quarter. Need: logo, color palette, typography system, packaging mockups for 3 SKUs, social media template kit. Looking for someone with FMCG/D2C experience.',
    required_skills: ['Brand Identity', 'Logo Design', 'Illustration'],
    budget_min: 25000,
    budget_max: 50000,
    type: 'fixed',
  },
  {
    client_email: 'tara.cmo@example.com',
    title: 'Edit 8 product explainer videos — 60-90s each',
    description: 'We have raw footage + scripts for 8 product explainer videos. Need them tightened, with motion graphics callouts, transitions, music. Style: clean, SaaS-y, similar to Linear/Vercel videos.',
    required_skills: ['Video Editing', 'After Effects', 'Motion Design'],
    budget_min: 40000,
    budget_max: 80000,
    type: 'fixed',
  },
  {
    client_email: 'meera.founder@example.com',
    title: 'AWS cost audit + migration plan',
    description: 'Our AWS bill is climbing. Need someone to audit current usage, identify waste, and propose a migration plan (probably to ECS Fargate + spot). Some hands-on implementation expected after sign-off.',
    required_skills: ['AWS', 'DevOps', 'Kubernetes'],
    budget_min: 60000,
    budget_max: 120000,
    type: 'hourly',
  },
  {
    client_email: 'dev.ceo@example.com',
    title: 'Build an Android app for our loyalty program',
    description: 'Native Android app for a loyalty/rewards program. Features: signup, points balance, rewards catalog, redemption flow, push notifications. iOS not in scope yet.',
    required_skills: ['Android Development', 'Kotlin'],
    budget_min: 120000,
    budget_max: 200000,
    type: 'fixed',
  },
];

async function findOrCreateUser(u: SeedUser) {
  const { data: existing } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const found = existing.users.find((x) => x.email === u.email);
  if (found) return found.id;

  const { data, error } = await admin.auth.admin.createUser({
    email: u.email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: u.name },
  });
  if (error) throw error;
  return data.user.id;
}

async function main() {
  console.log('Seeding demo data…');

  const userIdByEmail = new Map<string, string>();

  for (const u of [...FREELANCERS, ...CLIENTS]) {
    const id = await findOrCreateUser(u);
    userIdByEmail.set(u.email, id);
    await admin.from('users').update({ name: u.name, role: u.role, verified: true }).eq('id', id);
  }
  console.log(`✓ ${FREELANCERS.length + CLIENTS.length} users`);

  for (const f of FREELANCERS) {
    const id = userIdByEmail.get(f.email)!;
    await admin.from('freelancer_profiles').upsert({
      user_id: id,
      bio: f.bio ?? null,
      hourly_rate: f.hourly_rate ?? null,
      availability: 'project',
      skills: f.skills ?? [],
      education: [],
      experience: [],
    });
    if (f.portfolio) {
      const { data: existing } = await admin
        .from('portfolio_projects')
        .select('id')
        .eq('user_id', id)
        .limit(1);
      if (!existing || existing.length === 0) {
        await admin.from('portfolio_projects').insert(
          f.portfolio.map((p) => ({
            user_id: id,
            title: p.title,
            description: p.description,
            tech_stack: p.tech_stack,
            live_link: p.live_link ?? null,
            category: f.skills?.[0] ?? null,
            media_urls: [],
          })),
        );
      }
    }
    await admin.rpc('compute_completeness_score', { target_user_id: id });
  }
  console.log(`✓ profiles + portfolios`);

  for (const p of PROJECTS) {
    const clientId = userIdByEmail.get(p.client_email)!;
    const { data: existing } = await admin
      .from('projects')
      .select('id')
      .eq('client_id', clientId)
      .eq('title', p.title)
      .maybeSingle();
    if (existing) continue;
    await admin.from('projects').insert({
      client_id: clientId,
      title: p.title,
      description: p.description,
      required_skills: p.required_skills,
      budget_min: p.budget_min,
      budget_max: p.budget_max,
      type: p.type,
      status: 'open',
    });
  }
  console.log(`✓ ${PROJECTS.length} projects`);

  console.log('\nDemo accounts (password: TalentStage123!):');
  console.log('  Freelancer: priya.dev@example.com');
  console.log('  Client:     meera.founder@example.com');
  console.log('\nDone.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
