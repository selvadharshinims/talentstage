'use client';

import { Button } from '@/components/ui/button';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from 'sonner';

export function GoogleButton({ mode }: { mode: 'login' | 'signup' }) {
  async function onClick() {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
    if (error) toast.error(error.message);
  }

  return (
    <Button variant="outline" className="w-full" onClick={onClick} type="button">
      <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
        <path
          fill="#EA4335"
          d="M12 5.04c2.17 0 4.11.74 5.65 2.19l4.23-4.23C19.45 1.04 15.95 0 12 0 7.31 0 3.25 2.69 1.28 6.61l4.92 3.82C7.16 7.34 9.36 5.04 12 5.04z"
        />
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.82-.07-1.61-.21-2.36H12v4.45h6.45c-.28 1.5-1.13 2.78-2.41 3.63l3.9 3.03c2.28-2.1 3.55-5.21 3.55-8.75z"
        />
        <path
          fill="#FBBC05"
          d="M6.2 14.43c-.27-.79-.42-1.63-.42-2.43s.15-1.64.42-2.43L1.28 5.75A11.96 11.96 0 0 0 0 12c0 1.93.46 3.76 1.28 5.39l4.92-2.96z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.25 0 5.98-1.07 7.97-2.91l-3.9-3.03c-1.08.72-2.46 1.16-4.07 1.16-2.64 0-4.88-1.78-5.68-4.17l-4.92 2.96C3.25 21.31 7.31 24 12 24z"
        />
      </svg>
      {mode === 'login' ? 'Sign in with Google' : 'Sign up with Google'}
    </Button>
  );
}
