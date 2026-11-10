import { NextRequest } from 'next/server';
import { proxyApiRequest } from '@/lib/server-api';

function handle(request: NextRequest) {
  return proxyApiRequest(request, ['notifications']);
}

export const GET = handle;
export const PATCH = handle;
