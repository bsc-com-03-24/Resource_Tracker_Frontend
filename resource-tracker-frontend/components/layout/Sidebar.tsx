'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV, type Role } from '../../lib/nav';

interface Props {
  role?: Role;
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ role, open, onClose }: Props) {
  const pathname = usePathname();
  const items = role ? NAV[role].filter((i) => !i.hidden) : [];

  return (
    <>
      {/* Backdrop only matters on phones; CSS hides it on desktop */}
      <div className={`backdrop ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside id="app-sidebar" className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Main navigation">
        <nav>
          <ul>
            {items.map((item) => {
              const href = `/${role}/${item.path}`;
              const active = pathname === href || (!item.end && pathname.startsWith(`${href}/`));
              return (
                <li key={item.path}>
                  <Link
                    href={href}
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
      </aside>
    </>
  );
}
