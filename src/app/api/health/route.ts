import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { isSupabaseConfigured } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startedAt = Date.now();
  let dbHealthy = false;
  let trainCount = 0;

  try {
    const db = await getDb();
    trainCount = db.trains.length;
    dbHealthy = trainCount > 0;
  } catch {
    dbHealthy = false;
  }

  const secret = process.env.RAILNOVA_SESSION_SECRET;
  const authSecretConfigured = Boolean(secret && secret.length >= 16);
  const healthy = dbHealthy && (process.env.NODE_ENV !== 'production' || authSecretConfigured);

  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      latencyMs: Date.now() - startedAt,
      checks: {
        database: dbHealthy ? 'ok' : 'error',
        trainsLoaded: trainCount,
        authSecretConfigured,
        supabaseConfigured: isSupabaseConfigured(),
      },
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
