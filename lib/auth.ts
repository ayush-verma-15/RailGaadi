import { SignJWT, jwtVerify } from 'jose';

export type UserRole = 'passenger' | 'staff' | 'admin';

export interface AuthPayload {
  sub: string;
  username: string;
  pnr: string;
  role: UserRole;
  journey: {
    trainNumber: string;
    journeyDate: string;
  };
}

const encoder = new TextEncoder();

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters');
  }
  return encoder.encode(secret);
}

export async function createSessionToken(payload: Omit<AuthPayload, 'sub'> & { sub?: string }) {
  const ttl = process.env.JWT_EXPIRES_IN === '1d' ? '1d' : '7d';
  return new SignJWT({
    username: payload.username,
    pnr: payload.pnr,
    role: payload.role,
    journey: payload.journey,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub || payload.username)
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(await getSecret());
}

export async function verifySessionToken(token: string): Promise<AuthPayload | null> {
  try {
    const { payload } = await jwtVerify(token, await getSecret(), { algorithms: ['HS256'] });
    return payload as unknown as AuthPayload;
  } catch {
    return null;
  }
}

export function maskPnr(pnr: string) {
  return `${pnr.slice(0, 2)}****${pnr.slice(-2)}`;
}

export function isValidPnr(pnr: unknown): boolean {
  return /^\d{10}$/.test(String(pnr || '').trim());
}
