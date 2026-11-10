import { NextRequest } from 'next/server';
import { proxyApiRequest } from '../../../../../lib/server-api';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyApiRequest(request, ['teams', id, 'members']);
}
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyApiRequest(request, ['teams', id, 'members']);
}
