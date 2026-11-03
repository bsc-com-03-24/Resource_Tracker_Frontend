'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Role, User } from './auth';

// The logged-in user, as reported by the backend. `department` is needed for
// Team Lead and Department Manager, whose view is limited to their department.
export type SessionUser = User & { department?: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';
const ROLES: Role[] = ['team_lead', 'line_manager', 'department_manager', 'managing_director'];
const isRole = (v: string): v is Role => (ROLES as string[]).includes(v);


export function demoUser(role: Role): SessionUser {
  const names: Record<Role, string> = {
    team_lead: "Test Team Lead",
    line_manager: "Test Line Manager",
    department_manager: "Test Department Manager",
    managing_director: "Test Managing Director",
  };

  const departmentsByRole: Record<Role, string> = {
    team_lead: "Operations",
    line_manager: "Technology",
    department_manager: "Operations",
    managing_director: "Operations",
  };

  return {
    id: ROLES.indexOf(role) + 1,
    name: names[role],
    role,
    department: departmentsByRole[role],
  };
}

// THE ONE PLACE that decides who the user is. Everything else in Inventory
// (what is shown, which buttons appear) follows from the user returned here.
//
// With a backend: GET /api/auth/me must return { "user": { id, name, role, department } }
// for a logged-in user and 401 otherwise. If the team's login stores the user
// somewhere else (a context, for example), change this function only.
async function getCurrentUser(): Promise<SessionUser | null> {
  if (API_URL === '') {
    // No backend configured. Only allowed during development, never in production.
    if (process.env.NODE_ENV === 'production') return null;
    // To try another role locally, put NEXT_PUBLIC_DEV_ROLE=team_lead in .env.local
    // and restart `npm run dev`. There is no role picker in the page.
    const dev = process.env.NEXT_PUBLIC_DEV_ROLE ?? '';
    return demoUser(isRole(dev) ? dev : 'line_manager');
  }
  try {
    const res = await fetch(`${API_URL}/api/auth/me`, { credentials: 'include' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user as SessionUser;
  } catch {
    return null;
  }
}

export function useCurrentUser(): { user: SessionUser | null; loading: boolean } {
  const router = useRouter();
  const pathname = usePathname();
  const [fetched, setFetched] = useState<{ user: SessionUser | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((u) => {
      if (!cancelled) setFetched({ user: u });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const user = fetched?.user ?? null;
  const loading = fetched === null;
  const missing = !loading && user === null;

  // Not logged in: send the user to the login page and bring them back afterwards.
  useEffect(() => {
    if (missing) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [missing, pathname, router]);

  return { user, loading };
}
