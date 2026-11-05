'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { mapApiUser, type User } from './auth';

export type SessionUser = User;

type UserState = {
  user: SessionUser | null;
  error: string | null;
};

async function getCurrentUser(): Promise<SessionUser | null> {
  const response = await fetch('/api/auth/me', {
    credentials: 'same-origin',
    cache: 'no-store',
  });

  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error('Unable to load your account. Please try again.');
  }

  const data: unknown = await response.json();
  const user = mapApiUser(data);
  if (!user) {
    throw new Error('The API returned an account with an unsupported role or profile.');
  }
  return user;
}

export function useCurrentUser(): {
  user: SessionUser | null;
  loading: boolean;
  error: string | null;
} {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<UserState | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((user) => {
        if (!cancelled) setState({ user, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            user: null,
            error:
              error instanceof Error
                ? error.message
                : 'Unable to load your account.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loading = state === null;
  const user = state?.user ?? null;
  const missing = !loading && user === null && state?.error === null;

  useEffect(() => {
    if (missing) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [missing, pathname, router]);

  return { user, loading, error: state?.error ?? null };
}
