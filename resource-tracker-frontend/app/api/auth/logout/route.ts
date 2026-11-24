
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
  let logoutError: { message: string; status: number } | null = null;

  if (accessToken && refreshToken) {
    try {
      const backendResponse = await fetch(backendApiUrl('auth/logout'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });
      if (!backendResponse.ok) {
        const body = await backendResponse.json().catch(() => null);
        logoutError = {
          message: typeof body?.message === 'string' ? body.message : `The backend could not revoke the session (${backendResponse.status}).`,
          status: backendResponse.status,
        };
      }
    } catch {
      logoutError = { message: 'The local session was ended, but the authentication service could not revoke it.', status: 502 };
    }
  }

  const response = logoutError
    ? NextResponse.json({ ok: false, message: logoutError.message }, { status: logoutError.status })
    : NextResponse.json({ ok: true });

  clearAuthCookies(response);

  return response;
}

