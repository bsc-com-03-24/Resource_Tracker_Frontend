import { NextRequest, NextResponse } from 'next/server';
import { proxyApiRequest } from '@/lib/server-api';

export async function GET(request: NextRequest, { params }: { params: Promise<{ actorId: string }> }) {
  const { actorId } = await params;
  if (!/^\d+$/.test(actorId) || Number(actorId) < 1) {
    return NextResponse.json({ message: 'Actor ID must be a positive integer.' }, { status: 400 });
  }
  return proxyApiRequest(request, ['audit', 'actors', actorId]);
}
