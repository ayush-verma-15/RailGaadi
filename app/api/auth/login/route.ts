import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken, isValidPnr, maskPnr } from '@/lib/auth';
import { consumeRateLimit, exceedsJsonSize, readClientIp, sanitizeText } from '@/lib/security';

interface PnrProviderResponse {
  valid?: boolean;
  passengerName?: string;
  trainNumber?: string;
  journeyDate?: string;
  [key: string]: unknown;
}

export async function POST(request: NextRequest) {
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

    const providerUrl = process.env.PNR_VERIFY_URL;
    let verified: PnrProviderResponse;

    if (!providerUrl) {
      if (process.env.NODE_ENV !== 'development' || pnr !== '1234567890') {
        return NextResponse.json(
          { error: 'PNR verification is not configured. Set PNR_VERIFY_URL and PNR_VERIFY_API_KEY.' },
          { status: 503 }
        );
      }

      verified = {
        valid: true,
        passengerName: 'John Doe',
        trainNumber: '12345',
        journeyDate,
      };

      if (username.toLowerCase() !== 'john doe' || trainNumber !== '12345') {
        return NextResponse.json(
          { error: 'The PNR and journey details do not match.' },
          { status: 401 }
        );
      }
    } else {
      const providerResponse = await fetch(providerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.PNR_VERIFY_API_KEY
          ? { Authorization: `Bearer ${process.env.PNR_VERIFY_API_KEY}` }
          : {}),
      },
      body: JSON.stringify({ pnr, trainNumber, journeyDate, passengerName: username }),
      cache: 'no-store',
      });

      if (!providerResponse.ok) {
        return NextResponse.json({ error: 'PNR verification failed.' }, { status: 401 });
      }

      verified = (await providerResponse.json()) as PnrProviderResponse;
    }

    const passengerMatches = !verified.passengerName || verified.passengerName.trim().toLowerCase() === username.toLowerCase();
    const trainMatches = !verified.trainNumber || verified.trainNumber === trainNumber;
    const dateMatches = !verified.journeyDate || verified.journeyDate === journeyDate;

    if (verified.valid !== true || !passengerMatches || !trainMatches || !dateMatches) {
      return NextResponse.json({ error: 'The PNR and journey details do not match.' }, { status: 401 });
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
      secure: process.env.NODE_ENV === 'production',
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
