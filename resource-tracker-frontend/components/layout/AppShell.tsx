
'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import type { ShellUser } from './ProfileMenu';
import './shell.css';

// Placeholder until auth exists; the auth owner passes the real user from the layout.
const PLACEHOLDER_USER: ShellUser = {
  name: 'Demo User',
  email: 'demo@example.com',
};

interface Props {
  children: ReactNode;
  user?: ShellUser;
  onSignOut?: () => void;
}

export default function AppShell({
  children,
  user = PLACEHOLDER_USER,
  onSignOut,
}: Props) {
  const pathname = usePathname();
  const { user: currentUser, loading, error } = useCurrentUser();
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const menuOpen = menuOpenPath === pathname;

  // Use the authenticated user's role instead of reading it from the URL.
  // Routes such as /requests do not contain a role in their path.
  const role = currentUser?.role;

  // The drawer is only open for the path on which it was opened.
  useEffect(() => {
    if (!menuOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpenPath(null);
    };

    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Wait for the current user's role to load before showing the shared navigation.
  if (loading) {
    return <div className="shell">{children}</div>;
  }

  if (error) {
    return (
      <main className="m-6 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800" role="alert">
        {error}
      </main>
    );
  }

  return (
    <div className="shell">
      <TopBar
        role={role}
        user={currentUser ? {
          name: currentUser.name,
          email: currentUser.email,
        } : user}
        onSignOut={onSignOut}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpenPath(menuOpen ? null : pathname)}
      />
      <Sidebar
        role={role}
        open={menuOpen}
        onClose={() => setMenuOpenPath(null)}
      />
      <main className="content">
        <div className="content__inner">{children}</div>
      </main>
    </div>
  );
}
