
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ACCESS_TOKEN_COOKIE, backendApiUrl } from '@/lib/server-api';

const roleMap = {
  ADMIN: 'admin',
  TEAM_LEAD: 'team_lead',
  DEPARTMENT_MANAGER: 'department_manager',
  MANAGING_DIRECTOR: 'managing_director',
} as const;

export async function GET() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!accessToken) {
    return NextResponse.json(
      { message: 'Not authenticated.' },
      { status: 401 }
    );
  }

  try {
    const backendResponse = await fetch(backendApiUrl('auth/me'), {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: 'no-store',
    });

    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: 'Unable to retrieve the current user.' },
        { status: backendResponse.status }
      );
    }

    const response = await backendResponse.json();
    const profile = response && typeof response === 'object' && 'user' in response
      ? response.user
      : response;
    if (!profile || typeof profile !== 'object') {
      return NextResponse.json({ message: 'Invalid user profile returned.' }, { status: 502 });
    }
    const role = typeof profile.role === 'string'
      ? roleMap[profile.role as keyof typeof roleMap]
      : undefined;

    if (!role || !profile.active) {
      return NextResponse.json(
        { message: 'Unsupported role or inactive account.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      user: {
        id: profile.id,
        name: typeof profile.name === 'string' ? profile.name : profile.fullName,
        username: profile.username,
        email: profile.email,
        position: typeof profile.position === 'string' ? profile.position : typeof profile.jobTitle === 'string' ? profile.jobTitle : undefined,
        address: typeof profile.address === 'string' ? profile.address : undefined,
        contactNumber: typeof profile.contactNumber === 'string' ? profile.contactNumber : typeof profile.phoneNumber === 'string' ? profile.phoneNumber : typeof profile.contact === 'string' ? profile.contact : undefined,
        role,
        department: profile.department ?? null,
        teams: Array.isArray(profile.teams) ? profile.teams : [],
        teamIds: Array.isArray(profile.teamIds) ? profile.teamIds : [],
        active: profile.active === true,
      },
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to reach the backend.' },
      { status: 502 }
    );
  }
}
