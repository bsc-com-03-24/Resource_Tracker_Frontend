export type Role =
  | 'team_lead'
  | 'line_manager'
  | 'department_manager'
  | 'managing_director';

export type User = {
  id: number;
  name: string;
  role: Role;
};

export type LoginResult =
  | { ok: true; user: User }
  | { ok: false; message: string };

// Base URL of the backend API, set in .env.local (e.g. http://localhost:8000).
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

export async function login(
  username: string,
  password: string
): Promise<LoginResult> {
  try {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    });

    if (res.status === 401) {
      return { ok: false, message: 'Incorrect username or password.' };
    }
    if (!res.ok) {
      return { ok: false, message: 'Something went wrong on our side. Try again.' };
    }

    const data = await res.json();
    return { ok: true, user: data.user as User };
  } catch {
    return {
      ok: false,
      message: "Can't reach the server. Check your connection and try again.",
    };
  }
}

export function dashboardFor(role: Role): string {
  const routes: Record<Role, string> = {
    team_lead: '/dashboard/team-lead',
    line_manager: '/dashboard/line-manager',
    department_manager: '/dashboard/department',
    managing_director: '/dashboard/executive',
  };
  return routes[role];
}