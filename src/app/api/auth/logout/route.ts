import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getClearSessionCookieConfig } from '@/lib/auth';
import { createClient, isSupabaseConfigured } from '@/utils/supabase/server';

export async function POST() {
  try {
    if (isSupabaseConfigured()) {
      const supabase = createClient(await cookies());
      await supabase.auth.signOut();
    }
  } catch {
    // Ignore Supabase signOut errors so local session logout always succeeds
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(getClearSessionCookieConfig());
  return res;
}
