import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken, isValidPnr, maskPnr } from '@/lib/auth';
import { isStrictPnrVerificationMatch } from '@/lib/pnr-verification';
import { consumeRateLimit, exceedsJsonSize, readClientIp, sanitizeText } from '@/lib/security';

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Passenger login is disabled until authorized booking ownership and OTP verification are available.' },
      { status: 503 }
    );
  }

  try {
    if (exceedsJsonSize(request)) {
      return NextResponse.json({ error: 'Request payload is too large.', code: 'PAYLOAD_TOO_LARGE' }, { status: 413 });
    }

    const rateLimit = consumeRateLimit(`login:${readClientIp(request)}`, 5, 60 * 1000);
    if (!rateLimit.allowed) {
      const response = NextResponse.json({ error: 'Too many login attempts. Please try again later.', code: 'RATE_LIMITED' }, { status: 429 });
      response.headers.set('Retry-After', String(rateLimit.retryAfterSeconds));
      return response;
    }
    const body = await request.json();
    const username = sanitizeText(body.username, 80);
    const pnr = String(body.pnr || '').replace(/\D/g, '');
    const trainNumber = String(body.trainNumber || '').trim();
    const journeyDate = String(body.journeyDate || '').trim();

    if (!username || !pnr || !trainNumber || !journeyDate) {
      return NextResponse.json({ error: 'Username, PNR, train number, and journey date are required.' }, { status: 400 });
    }
    if (!isValidPnr(pnr)) {
      return NextResponse.json({ error: 'PNR must contain exactly 10 digits.' }, { status: 400 });
    }

    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      return NextResponse.json(
        { error: 'Passenger login is not configured. Set a JWT_SECRET of at least 32 characters.' },
        { status: 503 }
      );
    }

    if (process.env.NODE_ENV !== 'development' || process.env.PNR_VERIFY_MOCK !== 'true') {
      return NextResponse.json(
        { error: 'Local test login is disabled. Passenger login requires an authorized booking-ownership provider and OTP verification.' },
        { status: 503 }
      );
    }

    const verified = {
      valid: true,
      pnrNumber: pnr,
      passengerName: username,
      trainNumber,
      journeyDate,
    };

    if (!isStrictPnrVerificationMatch(verified, { pnr, passengerName: username, trainNumber, journeyDate })) {
      return NextResponse.json(
        { error: 'The provider could not verify the PNR, passenger name, train number, and journey date.' },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      sub: username,
      username,
      pnr: maskPnr(pnr),
      role: 'passenger',
      journey: { trainNumber, journeyDate },
    });

    const response = NextResponse.json({
      success: true,
      user: { username, role: 'passenger', pnr: maskPnr(pnr), trainNumber, journeyDate },
    });

    response.cookies.set('railpulse_session', token, {
      httpOnly: true,
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error('PNR login failed:', error);
    return NextResponse.json({ error: 'Unable to complete PNR login.' }, { status: 500 });
  }
}
