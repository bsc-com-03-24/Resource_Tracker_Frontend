'use client';

import type { ReactNode } from 'react';
import { useCurrentUser } from '@/lib/useCurrentUser';

export default function UsersLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useCurrentUser();

  if (loading) {
    return <main className="p-6 text-sm text-muted-foreground">Checking access…</main>;
  }

  if (!user) return null;

  if (user.role !== 'admin') {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-semibold">Access restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Only users with the ADMIN role can manage user accounts.
        </p>
      </main>
    );
  }

  return children;
}
