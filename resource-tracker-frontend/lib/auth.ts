
export type Role =
  | 'admin'
  | 'team_lead'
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

const roles: Role[] = [
  'admin',
  'team_lead',
  'department_manager',
  'managing_director',
];

function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) return false;

  const user = value as Record<string, unknown>;

  return (
    typeof user.id === 'number' &&
    typeof user.name === 'string' &&
    typeof user.role === 'string' &&
    roles.includes(user.role as Role)
  );
}

export async function login(
  username: string,
  password: string
): Promise<LoginResult> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    });

    const data: unknown = await res.json().catch(() => null);

    if (res.status === 401) {
      return { ok: false, message: 'Incorrect username or password.' };
    }

    if (!res.ok) {
      const message =
        typeof data === 'object' && data !== null && 'message' in data
          ? String(data.message)
          : `Login failed (${res.status})`;

      return { ok: false, message };
    }

    if (
      typeof data === 'object' &&
      data !== null &&
      'user' in data &&
      isUser(data.user)
    ) {
      return { ok: true, user: data.user };
    }

    return { ok: false, message: 'Invalid user information returned.' };
  } catch {
    return {
      ok: false,
      message: 'Unable to connect. Please try again.',
    };
  }
}

export function dashboardFor(role: Role): string {
  const routes: Record<Role, string> = {
    admin: '/dashboard/Admin',
    team_lead: '/dashboard/team-lead',
    department_manager: '/dashboard/department',
    managing_director: '/dashboard/executive',
  };

  return routes[role];
}
