
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const roleMap: Record<
  string,
  'team_lead' | 'department_manager' | 'managing_director'
> = {
  TEAM_LEAD: 'team_lead',
  DEPARTMENT_MANAGER: 'department_manager',
  MANAGING_DIRECTOR: 'managing_director',
  ADMIN:  'managing_director',
};

export async function GET() {
  if (!API_URL) {
    return NextResponse.json(
      { message: 'Backend URL is not configured.' },
      { status: 503 }
    );
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get('accessToken')?.value;

  if (!accessToken) {
    return NextResponse.json(
      { message: 'Not authenticated.' },
      { status: 401 }
    );
  }

  try {
    const backendResponse = await fetch(`${API_URL}/api/v1/auth/me`, {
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

    const profile = await backendResponse.json();
    const role = roleMap[profile.role];

    if (!role || !profile.active) {
      return NextResponse.json(
        { message: 'Unsupported role or inactive account.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      user: {
        id: profile.id,
        name: profile.fullName,
        role,
        department: profile.department ?? undefined,
      },
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to reach the backend.' },
      { status: 502 }
    );
  }
}
