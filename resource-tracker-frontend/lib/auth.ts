export type Role =
  | 'member'
  | 'team_lead'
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
  email: string;
  role: Role;
  department?: string;
  departmentId?: number;
  teamIds?: number[];
  teamNames?: string[];
};

export type LoginResult =
  | { ok: true; user: User }
  | { ok: false; message: string };

const API_ROLE_MAP: Record<string, Role> = {
  MEMBER: 'member',
  TEAM_LEAD: 'team_lead',
  DEPARTMENT_MANAGER: 'department_manager',
  MANAGING_DIRECTOR: 'managing_director',
};

export function mapApiUser(value: unknown): User | null {
  if (typeof value !== 'object' || value === null) return null;

  const record = value as Record<string, unknown>;
  const rawRole = typeof record.role === 'string' ? record.role.toUpperCase() : '';
  const role = API_ROLE_MAP[rawRole];
  const id = record.id;
  const name = record.fullName ?? record.name ?? record.username;

  if (
    typeof id !== 'number' ||
    typeof name !== 'string' ||
    typeof record.email !== 'string' ||
    !role
  ) {
    return null;
  }

  const department =
    typeof record.department === 'string'
      ? record.department
      : typeof record.department === 'object' &&
          record.department !== null &&
          'name' in record.department &&
          typeof record.department.name === 'string'
        ? record.department.name
        : undefined;
  const departmentId =
    typeof record.department === 'object' &&
    record.department !== null &&
    'id' in record.department &&
    typeof record.department.id === 'number'
      ? record.department.id
      : undefined;

  return {
    id,
    name,
    email: record.email,
    role,
    department,
    departmentId,
    teamIds: Array.isArray(record.teamIds)
      ? record.teamIds.filter((teamId): teamId is number => typeof teamId === 'number')
      : undefined,
    teamNames: Array.isArray(record.teams)
      ? record.teams.filter((teamName): teamName is string => typeof teamName === 'string')
      : Array.isArray(record.teamNames)
        ? record.teamNames.filter((teamName): teamName is string => typeof teamName === 'string')
        : undefined,
  };
}

export async function login(
  username: string,
  password: string
): Promise<LoginResult> {
  let response: Response;
  try {
    response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username, password }),
    });
  } catch {
    return {
      ok: false,
      message: "Can't reach the server. Check your connection and try again.",
    };
  }

  if (response.status === 401) {
    return { ok: false, message: 'Incorrect username or password.' };
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    return { ok: false, message: 'The server returned an invalid response.' };
  }

  if (!response.ok) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'message' in data &&
      typeof data.message === 'string'
        ? data.message
        : 'Unable to sign in. Try again.';
    return { ok: false, message };
  }

  if (typeof data !== 'object' || data === null || !('user' in data)) {
    return { ok: false, message: 'The server returned an invalid account.' };
  }

  const user = mapApiUser(data.user);
  if (!user) {
    return {
      ok: false,
      message: 'This account has a role that is not supported by the application.',
    };
  }

  return { ok: true, user };
}

export function dashboardFor(role: Role): string {
  const routes: Record<Role, string> = {
    member: '/directory',
    team_lead: '/dashboard/team-lead',
    department_manager: '/dashboard/department',
    managing_director: '/dashboard/executive',
  };
  return routes[role];
}
