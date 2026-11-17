
export const AUTH_STORAGE_KEYS = {
  access: 'resource_tracker_access',
  refresh: 'resource_tracker_refresh',
} as const;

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

export function isRole(value: string): value is Role {
  return roles.includes(value as Role);
}

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(AUTH_STORAGE_KEYS.access) || null;
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(AUTH_STORAGE_KEYS.refresh) || null;
}

export function setStoredAuthTokens(tokens: {
  accessToken: string;
  refreshToken: string;
}): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(AUTH_STORAGE_KEYS.access, tokens.accessToken);
  window.localStorage.setItem(AUTH_STORAGE_KEYS.refresh, tokens.refreshToken);
}

export function clearStoredAuthTokens(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(AUTH_STORAGE_KEYS.access);
  window.localStorage.removeItem(AUTH_STORAGE_KEYS.refresh);
}

function responseErrorMessage(data: unknown, status: number): string {
  if (typeof data !== 'object' || data === null) {
    return `Login failed (${status})`;
  }

  const error = data as Record<string, unknown>;
  const message = typeof error.message === 'string' ? error.message : '';
  const details = Array.isArray(error.details)
    ? error.details.filter((detail): detail is string => typeof detail === 'string')
    : [];

  if (message && details.length) return `${message} ${details.join(' ')}`;
  if (message) return message;
  if (details.length) return details.join(' ');
  return `Login failed (${status})`;
}

function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) return false;

  const user = value as Record<string, unknown>;

  return (
    typeof user.id === 'number' &&
    typeof user.name === 'string' &&
    typeof user.role === 'string' &&
    isRole(user.role)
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

    if (!res.ok) {
      return { ok: false, message: responseErrorMessage(data, res.status) };
    }

    if (
      typeof data === 'object' &&
      data !== null &&
      'user' in data &&
      isUser(data.user)
    ) {
      const tokens =
        typeof data === 'object' && data !== null && 'tokens' in data &&
        data.tokens && typeof data.tokens === 'object' &&
        'accessToken' in data.tokens && typeof data.tokens.accessToken === 'string' &&
        'refreshToken' in data.tokens && typeof data.tokens.refreshToken === 'string'
          ? { accessToken: data.tokens.accessToken, refreshToken: data.tokens.refreshToken }
          : null;

      if (tokens) {
        setStoredAuthTokens(tokens);
      }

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
