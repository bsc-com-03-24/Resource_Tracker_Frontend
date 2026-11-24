'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getStoredAccessToken, isRole, type User } from './auth';
import { normalizeTeamIds } from './teamMembership';

// The logged-in user, as reported by the backend. `department` is needed for
// Team Lead and Department Manager, whose view is limited to their department.
export type SessionUser = User & {
  username?: string;
  email?: string;
  position?: string;
  address?: string;
  contact?: string;
  department?: string;
  departmentId?: number;
  teams?: Array<{ id?: number; name?: string }>;
  teamIds?: number[];
  active?: boolean;
};

// THE ONE PLACE that decides who the user is. Everything else in Inventory
// (what is shown, which buttons appear) follows from the user returned here.
//
// With a backend: GET /api/auth/me must return { "user": { id, name, role, department } }
// for a logged-in user and 401 otherwise. If the team's login stores the user
// somewhere else (a context, for example), change this function only.
async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const accessToken = getStoredAccessToken();
    const res = await fetch('/api/auth/me', {
    credentials: 'include',
    cache: 'no-store',
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (typeof data !== 'object' || data === null) {
      return null;
    }
    const value = 'user' in data ? data.user : data;
    const roleMap: Record<string, SessionUser['role']> = {
      ADMIN: 'admin', TEAM_LEAD: 'team_lead',
      DEPARTMENT_MANAGER: 'department_manager', MANAGING_DIRECTOR: 'managing_director',
    };
    const mappedRole = typeof value === 'object' && value !== null && 'role' in value && typeof value.role === 'string'
      ? roleMap[value.role] ?? value.role
      : undefined;
    if (
      typeof value !== 'object' || value === null ||
      !('id' in value) || typeof value.id !== 'number' ||
      !(('name' in value && typeof value.name === 'string') || ('fullName' in value && typeof value.fullName === 'string')) ||
      typeof mappedRole !== 'string' || !isRole(mappedRole)
    ) return null;
    const department = 'department' in value ? value.department : undefined;
    const departmentName = typeof department === 'string'
      ? department
      : typeof department === 'object' && department !== null && 'name' in department && typeof department.name === 'string'
        ? department.name
        : undefined;
    const departmentId = typeof department === 'object' && department !== null && 'id' in department && typeof department.id === 'number'
      ? department.id
      : 'departmentId' in value && typeof value.departmentId === 'number'
        ? value.departmentId
        : undefined;
    const profileRecord = value as Record<string, unknown>;
    const userName = typeof profileRecord.name === 'string'
      ? profileRecord.name
      : typeof profileRecord.fullName === 'string' ? profileRecord.fullName : '';
    return {
      id: value.id,
      name: userName,
      role: mappedRole,
      username: 'username' in value && typeof value.username === 'string' ? value.username : undefined,
      email: 'email' in value && typeof value.email === 'string' ? value.email : undefined,
      position: 'position' in value && typeof value.position === 'string'
        ? value.position
        : 'jobTitle' in value && typeof value.jobTitle === 'string' ? value.jobTitle : undefined,
      address: 'address' in value && typeof value.address === 'string' ? value.address : undefined,
      contact: 'contactNumber' in value && typeof value.contactNumber === 'string'
        ? value.contactNumber
        : 'phoneNumber' in value && typeof value.phoneNumber === 'string'
          ? value.phoneNumber
          : 'contact' in value && typeof value.contact === 'string' ? value.contact : undefined,
      department: departmentName,
      departmentId,
      teams: 'teams' in value && Array.isArray(value.teams)
        ? value.teams.flatMap((team): Array<{ id?: number; name?: string }> => typeof team === 'object' && team !== null
            ? [team as { id?: number; name?: string }]
            : typeof team === 'string' ? [{ name: team }] : [])
        : 'teamNames' in value && Array.isArray(value.teamNames)
          ? value.teamNames.flatMap((team): Array<{ name?: string }> => typeof team === 'string' ? [{ name: team }] : [])
          : undefined,
      teamIds: normalizeTeamIds(profileRecord.teamIds, profileRecord.teams),
      active: 'active' in value && typeof value.active === 'boolean' ? value.active : undefined,
    };
  } catch {
    return null;
  }
}

export function useCurrentUser(): { user: SessionUser | null; loading: boolean } {
  const router = useRouter();
  const pathname = usePathname();
  const [fetched, setFetched] = useState<{
    user: SessionUser | null;
    pathname: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((u) => {
      if (!cancelled) setFetched({ user: u, pathname });
    });
    return () => {
      cancelled = true;
    };
  // Recheck when navigation follows login. The root layout stays mounted
  // across client-side navigation, so a one-time fetch would keep the
  // unauthenticated result from before login.
  }, [pathname]);

  const currentFetch = fetched?.pathname === pathname ? fetched : null;
  const user = currentFetch?.user ?? null;
  const loading = currentFetch === null;
  const missing = !loading && user === null;

  // Not logged in: send the user to the login page and bring them back afterwards.
  useEffect(() => {
    if (
      missing &&
      pathname !== '/' &&
      pathname !== '/login' &&
      pathname !== '/password-setup'
    ) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [missing, pathname, router]);

  return { user, loading };
}
