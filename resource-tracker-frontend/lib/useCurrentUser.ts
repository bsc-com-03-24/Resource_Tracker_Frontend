'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Role, User } from './auth';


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
  if (API_URL === '') {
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
