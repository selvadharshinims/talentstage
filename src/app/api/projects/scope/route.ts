import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { scopingAssistantSchema } from '@/lib/validations/projects';
import { scopeProject } from '@/lib/ai/prompts/scoping-assistant';

export async function POST(req: Request) {
  const { error } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = scopingAssistantSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { result, fallback } = await scopeProject(parsed.data.raw_idea);
  return NextResponse.json({ brief: result, fallback });
}
