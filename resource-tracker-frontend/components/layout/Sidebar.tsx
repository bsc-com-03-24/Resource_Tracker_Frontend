
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV } from '@/lib/nav';

type Role = keyof typeof NAV;

interface Props {
  role?: Role;
  user: {
    name: string;
    role: string;
  };
  open: boolean;
  onClose: () => void;
  onSignOut: () => void | Promise<void>;
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || '?'
  );
}

export function Sidebar({
  role,
  user,
  open,
  onClose,
  onSignOut,
}: Props) {
  const pathname = usePathname();
  const items = role ? NAV[role] : [];

  return (
    <>
      <div
        className={`backdrop ${open ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="app-sidebar"
        className={`sidebar ${open ? 'is-open' : ''}`}
        aria-label="Main navigation"
      >
        <div className="sidebar__brand">
          <span className="sidebar__brand-icon">◇</span>
          <span>Resource Tracker</span>
        </div>

        <div className="sidebar__user">
          <span className="sidebar__avatar">
            {getInitials(user.name)}
          </span>

          <div className="sidebar__user-info">
            <strong>{user.name}</strong>
            <span>{user.role.replaceAll('_', ' ')}</span>
          </div>
        </div>

        <nav className="sidebar__nav">
          <ul>
            {items.map((item) => {
              const active = item.end
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={active ? 'active' : undefined}
                    aria-current={active ? 'page' : undefined}
                    onClick={onClose}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <button
          type="button"
          className="sidebar__logout"
          onClick={onSignOut}
        >
          <span aria-hidden="true">⇥</span>
          Logout
        </button>
      </aside>
    </>
  );
}
