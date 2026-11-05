import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  backendApiUrl,
  clearAuthCookies,
} from '@/lib/server-api';

export async function POST() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
  let response = new NextResponse(null, { status: 204 });

  if (refreshToken) {
    try {
      const upstream = await fetch(backendApiUrl('auth/logout'), {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(accessToken
            ? { authorization: `Bearer ${accessToken}` }
            : {}),
        },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });
      if (!upstream.ok && upstream.status !== 401) {
        response = NextResponse.json(
          { message: 'The API could not revoke the current session.' },
          { status: upstream.status }
        );
      }
    } catch {
      response = NextResponse.json(
        { message: 'Unable to reach the API while signing out.' },
        { status: 502 }
      );
    }
  }

  clearAuthCookies(response);
  return response;
}
