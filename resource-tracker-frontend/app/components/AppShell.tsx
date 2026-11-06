'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { dashboardFor, ROLE_LABELS } from '../../lib/auth';
import { inventoryRole } from '../../lib/inventory/permissions';
import { useCurrentUser } from '../../lib/useCurrentUser';

type IconName = 'home' | 'list' | 'history' | 'box' | 'bell' | 'shield' | 'user' | 'sliders' | 'logout' | 'menu';

const PATHS: Record<IconName, string[]> = {
  home: ['M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  list: ['M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'],
  history: ['M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2'],
  box: ['M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z', 'M3.3 7 12 12l8.7-5', 'M12 22V12'],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  shield: ['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'],
  user: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8'],
  sliders: ['M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5M21 12H9'],
  menu: ['M4 6h16M4 12h16M4 18h16'],
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

type NavItem = { label: string; href: string; icon: IconName };

function inventoryPath(role: Parameters<typeof inventoryRole>[0]): string {
  const inventoryRoleName = inventoryRole(role);
  return inventoryRoleName === 'team_lead'
    ? '/inventory/team-lead'
    : inventoryRoleName === 'department_manager'
      ? '/inventory/department-manager'
      : '/inventory/managing-director';
}

// Pages that do not exist yet simply show the "Page not available" screen
// (app/not-found.tsx). When a teammate builds one at that route, the link works.
function navItems(dashboardHref: string,requestsHref: string,role?: string): NavItem[] {
  const items: NavItem[] = [
    { label: "Profile", href: "/profile", icon: "user" },
    { label: "Dashboard", href: dashboardHref, icon: "home" },
    { label: "Requests", href: requestsHref, icon: "list" },
    { label: "Inventory", href: "/inventory", icon: "box" },
    { label: "Notifications", href: "/Notifications", icon: "bell" },
    { label: "Audit Trail", href: "/app/audit-trail", icon: "shield" },
    { label: "Settings", href: "/settings", icon: "sliders" },
    { label: "Teams", href: "/teams", icon: "user" },
  ];

  if (role === "managing_director") {
    items.push({
      label: "Departments",
      href: "/departments",
      icon: "box",
    });
  }

  return items;
}

const initials = (name: string) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

export default function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const inInventory = pathname === '/inventory' || pathname.startsWith('/inventory/');
  const roleLabel = user ? ROLE_LABELS[user.role] : '';

  
const requestsHref = user
  ? {
      team_lead: '/requests',
      line_manager: '/requests',
      department_manager: '/requests',
      managing_director: '/requests',
    }[user.role]
    : '/login';

  const items = navItems(user ? dashboardFor(user.role) : '/', requestsHref,user?.role);

  async function logout() {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ''}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Leave the page anyway.
    }
    router.replace('/login');
  }

  return (
    <div className="flex min-h-screen overflow-x-auto bg-[#f1f0ec] text-[#1f3d36]">
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        id="sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#1f3d36] px-3 py-5 text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center gap-2 px-3 text-lg font-bold">
          <Icon name="box" />
          Resource Tracker
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-xl bg-white/10 px-3 py-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#b5593a] text-sm font-bold">
            {user ? initials(user.name) : ''}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user?.name ?? 'Loading...'}</p>
            <p className="truncate text-xs text-white/70">{roleLabel}</p>
          </div>
        </div>

        <nav aria-label="Main" className="mt-5 flex-1 overflow-y-auto">
          <ul className="space-y-1">
            {items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${active ? 'bg-[#e4ece7] text-[#1f3d36]' : 'text-white/90 hover:bg-white/10'}`}
                  >
                    <Icon name={item.icon} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <button
          type="button"
          onClick={logout}
          className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/90 hover:bg-white/10"
        >
          <Icon name="logout" />
          Logout
        </button>
      </aside>

      <div
        className={`min-w-0 flex-1 transition-[margin] duration-300 ${open ? 'ml-64 lg:ml-0' : ''}`}
      >
        <header className="flex items-center justify-between gap-3 border-b border-[#e3e0d8] bg-[#fdfcf8] px-5 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-controls="sidebar"
              aria-expanded={open}
              className="rounded-lg p-1.5 hover:bg-[#f1f0ec] lg:hidden"
            >
              <Icon name="menu" />
            </button>
            <p className="text-sm text-[#5f6b66]">
              {user ? `${roleLabel}${user.department ? ` \u00b7 ${user.department}` : ''}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/notifications" aria-label="Notifications" className="text-[#5f6b66] hover:text-[#1f3d36]">
              <Icon name="bell" />
            </Link>
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-full bg-[#dbe5df] text-sm font-bold">
                {user ? initials(user.name) : ''}
              </span>
              <span className="hidden text-sm font-medium text-[#5f6b66] sm:inline">{user?.name}</span>
            </div>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
