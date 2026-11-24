
'use client';

import Link from 'next/link';
import NotificationSlot from './NotificationSlot';
import ProfileMenu, { type ShellUser } from './ProfileMenu';

interface Props {
  user: ShellUser;
  onSignOut?: () => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
}

export function Topbar({
  user,
  onSignOut,
  menuOpen,
  onToggleMenu,
}: Props) {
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
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <Link href="/" className="topbar__logo">
        Resource Tracker
      </Link>

      <div className="topbar__actions">
        <NotificationSlot />
        <ProfileMenu
          user={user}
          onSignOut={onSignOut}
        />
      </div>
    </header>
  );
}
