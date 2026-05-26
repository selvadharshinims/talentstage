import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

const schema = z.object({
  filename: z.string().min(1).max(200),
  content_type: z.string().regex(/^(image|video)\/(png|jpe?g|webp|gif|mp4)$/),
});

export async function POST(req: Request) {
  const { error, user } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const admin = createSupabaseAdminClient();
  const path = `${user.id}/${Date.now()}-${parsed.data.filename.replace(/[^a-z0-9.-]/gi, '_')}`;

  const { data, error: signErr } = await admin.storage
    .from('portfolio')
    .createSignedUploadUrl(path);
  if (signErr) return apiError('storage_error', 500, signErr.message);

  const publicUrl = admin.storage.from('portfolio').getPublicUrl(path).data.publicUrl;
  return NextResponse.json({
    path,
    upload_url: data.signedUrl,
    token: data.token,
    public_url: publicUrl,
  });
}
