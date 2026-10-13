'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { isRole } from '@/lib/nav';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import type { ShellUser } from './ProfileMenu';
import './shell.css';

// Placeholder until auth exists; the auth owner passes the real user from the layout.
const PLACEHOLDER_USER: ShellUser = { name: 'Demo User', email: 'demo@example.com' };

interface Props {
  children: ReactNode;
  user?: ShellUser;
  onSignOut?: () => void;
}

export default function AppShell({ children, user = PLACEHOLDER_USER, onSignOut }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  // The role is the first URL segment: /team-lead/requests -> "team-lead"
  const segment = pathname.split('/')[1];
  const role = isRole(segment) ? segment : undefined;

  // Close the drawer on navigation and on Escape.
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <div className="shell">
      <TopBar
        role={role}
        user={user}
        onSignOut={onSignOut}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((o) => !o)}
      />
      <Sidebar role={role} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="content">
        <div className="content__inner">{children}</div>
      </main>
    </div>
  );
}
