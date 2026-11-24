import { proxyApiRequest } from '@/lib/server-api';

export async function GET(request: Request) {
  return proxyApiRequest(request, ['requests']);
}

export async function POST(request: Request) {
  return proxyApiRequest(request, ['requests']);
}
