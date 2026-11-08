import { NextRequest } from 'next/server';
import { proxyApiRequest } from '@/lib/server-api';

export function GET(request: NextRequest) {
  return proxyApiRequest(request, ['audit', 'entries']);
}
