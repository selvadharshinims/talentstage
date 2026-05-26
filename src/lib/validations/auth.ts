import { z } from 'zod';

export const userRoleSchema = z.enum(['freelancer', 'client', 'both']);

export const setRoleSchema = z.object({
  role: userRoleSchema,
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  avatar_url: z.string().url().optional().nullable(),
});

export const verifyIdentitySchema = z
  .object({
    method: z.enum(['student_id', 'linkedin']),
    linkedin_url: z.string().url().optional(),
    document_url: z.string().url().optional(),
  })
  .refine(
    (d) => (d.method === 'linkedin' ? !!d.linkedin_url : !!d.document_url),
    { message: 'document_url or linkedin_url required for chosen method' },
  );

export type SetRoleInput = z.infer<typeof setRoleSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type VerifyIdentityInput = z.infer<typeof verifyIdentitySchema>;
