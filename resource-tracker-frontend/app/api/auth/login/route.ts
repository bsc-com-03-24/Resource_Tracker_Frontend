import { NextRequest, NextResponse } from 'next/server';
import {
  applyAuthCookies,
  backendApiUrl,
  parseTokenPair,
} from '../../../../lib/server-api';

const roleMap = {
  ADMIN: 'admin',
  TEAM_LEAD: 'team_lead',
  DEPARTMENT_MANAGER: 'department_manager',
  MANAGING_DIRECTOR: 'managing_director',
  admin: 'admin',
  team_lead: 'team_lead',
  department_manager: 'department_manager',
  managing_director: 'managing_director',
} as const;

function backendError(value: unknown, fallback: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return { message: fallback };
  }

  const body = value as Record<string, unknown>;
  const error: Record<string, unknown> = {
    message: typeof body.message === 'string' ? body.message : fallback,
  };

  // Preserve the backend's validation guidance and correlation details so a
  // backend 404 (or other failure) can be traced instead of becoming opaque.
  for (const field of ['details', 'code', 'correlationId', 'path']) {
    if (body[field] !== undefined) error[field] = body[field];
  }

  return error;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (
      typeof username !== 'string' ||
      !username.trim() ||
      typeof password !== 'string' ||
      !password
    ) {
      return NextResponse.json(
        { message: 'Username and password are required.' },
        { status: 400 }
      );
    }

    // Step 1: Authenticate with the backend.
    const loginResponse = await fetch(backendApiUrl('auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: username.trim(),
        password,
      }),
      cache: 'no-store',
    });

    const loginData: unknown = await loginResponse.json().catch(() => null);

    if (!loginResponse.ok) {
      return NextResponse.json(
        backendError(loginData, `Login failed (${loginResponse.status}).`),
        { status: loginResponse.status }
      );
    }

    const tokens = parseTokenPair(loginData);

    if (!tokens) {
      return NextResponse.json(
        { message: 'The backend did not return the required tokens.' },
        { status: 502 }
      );
    }

    // Step 2: Retrieve the profile using the access token.
    const profileResponse = await fetch(backendApiUrl('auth/me'), {
      headers: {
        Authorization: `Bearer ${tokens.accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const profile = await profileResponse.json().catch(() => null);

    if (!profileResponse.ok) {
      return NextResponse.json(
        backendError(profile, `Could not retrieve your profile (${profileResponse.status}).`),
        { status: profileResponse.status }
      );
    }

    const role = typeof profile?.role === 'string'
      ? roleMap[profile.role as keyof typeof roleMap]
      : undefined;
    const name = profile?.fullName;

    if (
      typeof profile?.id !== 'number' ||
      typeof name !== 'string' ||
      !role ||
      profile.active !== true
    ) {
      return NextResponse.json(
        { message: 'Your account has an unsupported role or is inactive.' },
        { status: 403 }
      );
    }

    // Keep the proxy session authenticated and retain the token response for
    // clients that send an explicit bearer token.
    const response = NextResponse.json({
      user: {
        id: profile.id,
        name,
        role,
        department: profile.department ?? undefined,
      },
      tokens,
    });

    applyAuthCookies(response, tokens);
    return response;
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to the authentication service.' },
      { status: 502 }
    );
  }
}
