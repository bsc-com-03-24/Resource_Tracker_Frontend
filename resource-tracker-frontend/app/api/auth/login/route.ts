import { NextResponse } from 'next/server';
import { mapApiUser } from '@/lib/auth';
import {
  applyAuthCookies,
  backendApiUrl,
  parseTokenPair,
} from '@/lib/server-api';

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== 'object' || body === null) {
    return NextResponse.json(
      { message: 'Enter your username and password.' },
      { status: 400 }
    );
  }

  const values = body as Record<string, unknown>;
  if (
    typeof values.username !== 'string' ||
    !values.username.trim() ||
    typeof values.password !== 'string' ||
    !values.password
  ) {
    return NextResponse.json(
      { message: 'Enter your username and password.' },
      { status: 400 }
    );
  }

  let loginResponse: Response;
  try {
    loginResponse = await fetch(backendApiUrl('auth/login'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: values.username.trim(),
        password: values.password,
      }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to reach the Resource Tracker API.' },
      { status: 502 }
    );
  }

  if (!loginResponse.ok) {
    const errorBody = await loginResponse.text();
    return new NextResponse(errorBody, {
      status: loginResponse.status,
      headers: {
        'content-type':
          loginResponse.headers.get('content-type') ?? 'application/json',
      },
    });
  }

  let loginData: unknown;
  try {
    loginData = await loginResponse.json();
  } catch {
    return NextResponse.json(
      { message: 'The Resource Tracker API returned invalid login data.' },
      { status: 502 }
    );
  }

  const tokens = parseTokenPair(loginData);
  if (!tokens) {
    return NextResponse.json(
      { message: 'The Resource Tracker API returned invalid login tokens.' },
      { status: 502 }
    );
  }

  let profileResponse: Response;
  try {
    profileResponse = await fetch(backendApiUrl('auth/me'), {
      headers: { authorization: `Bearer ${tokens.accessToken}` },
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to load your account from the Resource Tracker API.' },
      { status: 502 }
    );
  }

  if (!profileResponse.ok) {
    return NextResponse.json(
      { message: 'Unable to load your account from the Resource Tracker API.' },
      { status: profileResponse.status }
    );
  }

  let profile: unknown;
  try {
    profile = await profileResponse.json();
  } catch {
    return NextResponse.json(
      { message: 'The Resource Tracker API returned an invalid profile.' },
      { status: 502 }
    );
  }

  const role =
    typeof profile === 'object' &&
    profile !== null &&
    'role' in profile &&
    typeof profile.role === 'string'
      ? profile.role.toUpperCase()
      : '';
  if (role === 'ADMIN') {
    return NextResponse.json(
      { message: 'Administrator accounts are not allowed to use this application.' },
      { status: 403 }
    );
  }

  const user = mapApiUser(profile);
  if (!user) {
    return NextResponse.json(
      {
        message:
          'This account has a role that is not supported by the application.',
      },
      { status: 403 }
    );
  }

  const response = NextResponse.json({ user });
  applyAuthCookies(response, tokens);
  return response;
}