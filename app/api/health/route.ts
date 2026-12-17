import { NextResponse } from 'next/server';
import { hasDatabaseConnection, prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const startedAt = Date.now();
  let database: 'configured' | 'disconnected' | 'not-configured' = 'not-configured';

  if (hasDatabaseConnection()) {
    try {
      await prisma.user.findFirst({ select: { id: true } });
      database = 'configured';
    } catch (error) {
      console.error('Database health check failed:', error);
      database = 'disconnected';
    }
  }

  const health = {
    status: database === 'disconnected' ? 'degraded' : 'healthy',
    service: 'RailPulse AI',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    responseTimeMs: Date.now() - startedAt,
    integrations: {
      database,
      jwt: Boolean(process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32),
      pnrVerification: false,
      bookingOwnershipVerification: false,
      otpVerification: Boolean(
        process.env.TWILIO_ACCOUNT_SID
          && process.env.TWILIO_AUTH_TOKEN
          && process.env.TWILIO_VERIFY_SERVICE_SID
      ),
      railRadar: Boolean(process.env.RAILRADAR_API_KEY),
      mapTiler: Boolean(process.env.NEXT_PUBLIC_MAPTILER_API_KEY),
      weather: Boolean(process.env.OPENWEATHER_API_KEY),
      terrain: Boolean(process.env.OPENTOPOGRAPHY_API_KEY),
    },
  };

  return NextResponse.json(health, {
    status: database === 'disconnected' ? 503 : 200,
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
