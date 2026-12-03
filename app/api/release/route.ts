import { NextResponse } from 'next/server';
import packageJson from '@/package.json';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({
    service: packageJson.name,
    version: packageJson.version,
    environment: process.env.NODE_ENV,
    region: process.env.VERCEL_REGION || 'local',
    deploymentId: process.env.VERCEL_DEPLOYMENT_ID || null,
    gitCommit: process.env.VERCEL_GIT_COMMIT_SHA || null,
  }, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
