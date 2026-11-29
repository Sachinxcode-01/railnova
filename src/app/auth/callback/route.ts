import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/utils/supabase/server';
import { getDb, persistDb } from '@/lib/db';
import { getSessionCookieConfig, signSessionToken } from '@/lib/auth';
import { buildWelcomeEmail, sendEmail } from '@/lib/email';

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get('code');

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/signin?error=google_auth_failed`);
  }

  try {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !data.user?.email) {
      return NextResponse.redirect(`${origin}/auth/signin?error=google_auth_failed`);
    }

    const email = data.user.email.toLowerCase().trim();
    const displayName =
      (data.user.user_metadata?.full_name as string | undefined) ||
      (data.user.user_metadata?.name as string | undefined) ||
      email.split('@')[0];

    const db = await getDb();
    let user = db.users.find((u) => u.email.toLowerCase() === email);

    if (!user) {
      user = {
        id: `usr_${Date.now()}`,
        name: displayName,
        email,
        passwordHash: '',
        role: 'user',
        provider: 'google',
        savedPassengers: [],
        favouriteRoutes: [],
        favouriteDestinations: [],
        recentSearches: [],
        notifications: [
          {
            id: `notif_${Date.now()}`,
            title: 'Welcome to RailNova',
            message: 'Your Google account is connected and ready.',
            read: false,
            createdAt: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      db.auditLogs.unshift({
        id: `aud_${Date.now()}`,
        actorId: user.id,
        actorEmail: user.email,
        action: 'USER_REGISTER_GOOGLE',
        target: user.id,
        details: 'New account created via Google OAuth',
        timestamp: new Date().toISOString(),
      });
      await persistDb(db);
      void sendEmail(buildWelcomeEmail({ name: user.name, email: user.email }));
    }

    const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });
    const destination = user.role === 'admin' ? '/admin' : '/dashboard';
    const res = NextResponse.redirect(`${origin}${destination}`);
    res.cookies.set(getSessionCookieConfig(token));
    return res;
  } catch {
    return NextResponse.redirect(`${origin}/auth/signin?error=google_auth_failed`);
  }
}
