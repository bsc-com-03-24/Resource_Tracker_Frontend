'use client';

import Link from 'next/link';
import type { Role } from '@/lib/nav';
import NotificationSlot from './NotificationSlot';
import ProfileMenu, { type ShellUser } from './ProfileMenu';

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
        className="icon-btn topbar__menu"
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

      <Link href={role ? `/${role}` : '/'} className="topbar__logo">
        {/* Swap for the real logo asset (next/image) */}
        Resource Tracker
      </Link>

      <div className="topbar__actions">
        <NotificationSlot />
        <ProfileMenu user={user} role={role} onSignOut={onSignOut} />
      </div>
    </header>
  );
}
