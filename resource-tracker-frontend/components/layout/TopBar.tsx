'use client';

import Link from 'next/link';
import NotificationSlot from './NotificationSlot';
import { DASHBOARD_ROUTES } from '@/lib/nav';
import ProfileMenu, { type ShellUser } from './ProfileMenu';

type Role = keyof typeof DASHBOARD_ROUTES;

interface Props {
  role?: Role;
  user: ShellUser;
  onSignOut?: () => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
}

export default function TopBar({ role, user, onSignOut, menuOpen, onToggleMenu }: Props) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="icon-btn topbar_menu"
        aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={menuOpen}
        aria-controls="app-sidebar"
        onClick={onToggleMenu}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <Link
        href={role ? DASHBOARD_ROUTES[role] : '/'}
        className="topbar_logo"
      >
        Resource Tracker
      </Link>

      <div className="topbar_actions">
        <NotificationSlot />
        <ProfileMenu user={user} role={role} onSignOut={onSignOut} />
      </div>
    </header>
  );
}
