import { z } from 'zod';

export const availabilitySchema = z.enum(['full_time', 'part_time', 'project', 'unavailable']);

export const educationItemSchema = z.object({
  school: z.string().min(2).max(120),
  degree: z.string().min(2).max(120),
  year: z.number().int().min(1950).max(2100).optional(),
});

export const experienceItemSchema = z.object({
  company: z.string().min(2).max(120),
  title: z.string().min(2).max(120),
  from: z.string(),
  to: z.string().optional(),
  description: z.string().max(1000).optional(),
});

export const freelancerProfileSchema = z.object({
  bio: z.string().min(50).max(1000).optional(),
  hourly_rate: z.number().positive().max(100000).optional(),
  availability: availabilitySchema.optional(),
  education: z.array(educationItemSchema).max(10).optional(),
  experience: z.array(experienceItemSchema).max(20).optional(),
  skills: z.array(z.string().min(1).max(40)).max(20).optional(),
});

export const portfolioProjectSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().max(2000).optional(),
  tech_stack: z.array(z.string()).max(20).default([]),
  category: z.string().max(60).optional(),
  media_urls: z.array(z.string().url()).max(10).default([]),
  live_link: z.string().url().optional().nullable(),
});

export type FreelancerProfileInput = z.infer<typeof freelancerProfileSchema>;
export type PortfolioProjectInput = z.infer<typeof portfolioProjectSchema>;
