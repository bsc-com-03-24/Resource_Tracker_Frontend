'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { Role, User } from './auth';

// The user from the backend. `department` is needed for Team Lead and
// Department Manager, whose view is limited to their own department.
export type SessionUser = User & { department?: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';
const ROLES: Role[] = ['team_lead', 'line_manager', 'department_manager', 'managing_director'];
const isRole = (v: string): v is Role => (ROLES as string[]).includes(v);

export function demoUser(role: Role): SessionUser {
  const names: Record<Role, string> = {
    team_lead: 'Test Team Lead',
    line_manager: 'Test Line Manager',
    department_manager: 'Test Department Manager',
    managing_director: 'Test Managing Director',
  };
  return { id: ROLES.indexOf(role) + 1, name: names[role], role, department: 'Engineering' };
}

async function getCurrentUser(): Promise<SessionUser | null> {
  // No backend yet: behave as a Line Manager so the page can be demonstrated.
  if (API_URL === '') return demoUser('line_manager');
  try {
    const res = await fetch(`${API_URL}/api/auth/me`, { credentials: 'include' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user as SessionUser;
  } catch {
    return null;
  }
}

// In development, add ?as=team_lead (or line_manager, department_manager,
// managing_director) to the URL to preview a role. Ignored in production.
export function useCurrentUser(): { user: SessionUser | null; loading: boolean } {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const asRole = process.env.NODE_ENV !== 'production' ? params.get('as') : null;
  const override = useMemo(
    () => (asRole && isRole(asRole) ? demoUser(asRole) : null),
    [asRole]
  );

  const [fetched, setFetched] = useState<{ user: SessionUser | null } | null>(null);

  useEffect(() => {
    if (override) return;
    let cancelled = false;
    getCurrentUser().then((u) => {
      if (!cancelled) setFetched({ user: u });
    });
    return () => {
      cancelled = true;
    };
  }, [override]);

  const user = override ?? fetched?.user ?? null;
  const loading = !override && fetched === null;
  const missing = !loading && user === null;

  useEffect(() => {
    if (missing) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [missing, pathname, router]);

  return { user, loading };
}
