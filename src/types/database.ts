// Generated types should be replaced by `supabase gen types typescript --local`.
// This file provides hand-typed minimums until then.

export type UserRole = 'freelancer' | 'client' | 'both';
export type Availability = 'full_time' | 'part_time' | 'project' | 'unavailable';
export type TestStatus = 'in_progress' | 'passed' | 'failed';
export type ProjectType = 'fixed' | 'hourly';
export type ProjectStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type ProposalStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';
export type ContractStatus = 'active' | 'completed' | 'cancelled';
export type MilestoneStatus = 'pending' | 'submitted' | 'approved' | 'paid';
export type Plan = 'free' | 'pro';

export interface UserRow {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  role: UserRole | null;
  verified: boolean;
  completeness_score: number;
  created_at: string;
  updated_at: string;
}

export interface FreelancerProfileRow {
  user_id: string;
  bio: string | null;
  hourly_rate: number | null;
  availability: Availability | null;
  education: Array<{ school: string; degree: string; year?: number }>;
  experience: Array<{ company: string; title: string; from: string; to?: string; description?: string }>;
  skills: string[];
  updated_at: string;
}

export interface PortfolioProjectRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  tech_stack: string[];
  category: string | null;
  media_urls: string[];
  live_link: string | null;
  created_at: string;
}

export interface SkillBadgeRow {
  id: string;
  user_id: string;
  skill: string;
  score: number;
  verified_at: string;
  test_id: string | null;
}

export interface ProjectRow {
  id: string;
  client_id: string;
  title: string;
  description: string;
  required_skills: string[];
  budget_min: number | null;
  budget_max: number | null;
  deadline: string | null;
  type: ProjectType;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface ProposalAiScore {
  relevance_score: number;
  clarity_score: number;
  value_score: number;
  overall_score: number;
  red_flags: string[];
  highlight: string;
}

export interface ProposalRow {
  id: string;
  project_id: string;
  freelancer_id: string;
  bid_amount: number;
  timeline_days: number;
  cover_message: string;
  ai_score: ProposalAiScore | null;
  status: ProposalStatus;
  created_at: string;
}

export interface ContractRow {
  id: string;
  project_id: string;
  proposal_id: string;
  freelancer_id: string;
  client_id: string;
  agreed_amount: number;
  status: ContractStatus;
  created_at: string;
  completed_at: string | null;
}

export interface MilestoneRow {
  id: string;
  contract_id: string;
  title: string;
  amount: number;
  due_date: string | null;
  status: MilestoneStatus;
  deliverable_urls: string[];
  submitted_at: string | null;
  approved_at: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface TransactionRow {
  id: string;
  contract_id: string | null;
  milestone_id: string | null;
  user_id: string | null;
  amount: number;
  commission: number;
  net_amount: number;
  type: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  razorpay_signature: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  contract_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface MessageRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  project_id: string | null;
  content: string;
  created_at: string;
}
