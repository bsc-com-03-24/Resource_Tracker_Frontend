export type Role =
  | 'team_lead'
  | 'line_manager'
  | 'department_manager'
  | 'managing_director';

export const ROLE_LABELS: Record<Role, string> = {
  team_lead: 'Team Lead',
  line_manager: 'Line Manager',
  department_manager: 'Department Manager',
  managing_director: 'Managing Director',
};

export type User = {
  id: number;
  name: string;
  role: Role;
};

export type LoginResult =
  | { ok: true; user: User }
  | { ok: false; message: string };

const roles: Role[] = [
  'team_lead',
  'line_manager',
  'department_manager',
  'managing_director',
];

function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) return false;

  const user = value as Record<string, unknown>;
  return (
    typeof user.id === 'number' &&
    typeof user.name === 'string' &&
    roles.some((role) => role === user.role)
  );
}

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

    const data: unknown = await res.json();
    if (
      typeof data !== 'object' ||
      data === null ||
      !('user' in data) ||
      !isUser(data.user)
    ) {
      return { ok: false, message: 'The server returned an invalid account.' };
    }

    return { ok: true, user: data.user };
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