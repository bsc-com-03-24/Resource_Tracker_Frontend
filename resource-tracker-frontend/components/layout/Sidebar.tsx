'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV } from '@/lib/nav';

type Role = keyof typeof NAV;

interface Props {
  role?: Role;
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ role, open, onClose }: Props) {
  const pathname = usePathname();
  const items = role ? NAV[role] : [];
  console.log('SIDEBAR DEBUG:', {
  role,
  links: items.map((item) => item.label),
  });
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
        <nav>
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
      </aside>
    </>
  );
}