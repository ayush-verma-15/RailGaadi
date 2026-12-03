import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const token = request.cookies.get('railpulse_session')?.value;
  if (!token) return NextResponse.json({ authenticated: false }, { status: 401 });

  const payload = await verifySessionToken(token);
  if (!payload) return NextResponse.json({ authenticated: false }, { status: 401 });

  return NextResponse.json({
    authenticated: true,
    user: {
      username: payload.username,
      role: payload.role,
      pnr: payload.pnr,
      journey: payload.journey,
    },
  });
}
