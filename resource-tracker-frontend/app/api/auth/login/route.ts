import { NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const roleMap: Record<string, string> = {
  ADMIN: 'admin',
  TEAM_LEAD: 'team_lead',
  DEPARTMENT_MANAGER: 'department_manager',
  MANAGING_DIRECTOR: 'managing_director',

  admin: 'admin',
  team_lead: 'team_lead',
  department_manager: 'department_manager',
  managing_director: 'managing_director',
};

export async function POST(request: NextRequest) {
  if (!API_URL) {
    return NextResponse.json(
      { message: 'Backend URL is not configured.' },
      { status: 503 }
    );
  }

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
    const loginResponse = await fetch(`${API_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: username.trim(),
        password,
      }),
      cache: 'no-store',
    });

    const tokens = await loginResponse.json().catch(() => null);

    if (!loginResponse.ok) {
      return NextResponse.json(
        { message: tokens?.message || 'Login failed.' },
        { status: loginResponse.status }
      );
    }

    if (!tokens?.accessToken || !tokens?.refreshToken) {
      return NextResponse.json(
        { message: 'The backend did not return the required tokens.' },
        { status: 502 }
      );
    }

    // Step 2: Retrieve the profile using the access token.
    const profileResponse = await fetch(`${API_URL}/api/v1/auth/me`, {
      headers: {
        Authorization: `Bearer ${tokens.accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const profile = await profileResponse.json().catch(() => null);

    if (!profileResponse.ok) {
      return NextResponse.json(
        { message: profile?.message || 'Could not retrieve your profile.' },
        { status: profileResponse.status }
      );
    }

    const role = roleMap[profile?.role];
    const name = profile?.fullName;

    if (
      typeof profile?.id !== 'number' ||
      typeof name !== 'string' ||
      !role ||
      profile.active === false
    ) {
      return NextResponse.json(
        { message: 'Your account has an unsupported role or is inactive.' },
        { status: 403 }
      );
    }

    // Step 3: Create the frontend session.
    const response = NextResponse.json({
      user: {
        id: profile.id,
        name,
        role,
        department: profile.department ?? undefined,
      },
    });

    response.cookies.set('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: Number(tokens.accessTokenExpiresIn) || 900,
    });

    response.cookies.set('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: Number(tokens.refreshTokenExpiresIn) || 604800,
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to the authentication service.' },
      { status: 502 }
    );
  }
}