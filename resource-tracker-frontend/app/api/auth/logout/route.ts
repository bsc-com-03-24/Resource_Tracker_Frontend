
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  ACCESS_TOKEN_COOKIE,
  backendApiUrl,
  clearAuthCookies,
  REFRESH_TOKEN_COOKIE,
} from '@/lib/server-api';

export async function POST() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;

  if (accessToken && refreshToken) {
    try {
      await fetch(backendApiUrl('auth/logout'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });
    } catch {
      // Clear the local session even if the backend is unreachable.
    }
  }

  const response = NextResponse.json({ ok: true });

  clearAuthCookies(response);

  return response;
}

