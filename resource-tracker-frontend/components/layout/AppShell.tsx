
'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { DASHBOARD_ROUTES } from '@/lib/nav';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Topbar } from './TopBar';
import type { ShellUser } from './ProfileMenu';
import './shell.css';

const PLACEHOLDER_USER: ShellUser = {
  name: 'Demo User',
  email: 'demo@example.com',
};

interface Props {
  children: ReactNode;
  user?: ShellUser;
  onSignOut?: () => void;
}

// Each role is allowed to access only its own dashboard.
const DASHBOARD_ROLE_MAP = {
  [DASHBOARD_ROUTES.admin]: 'admin',
  [DASHBOARD_ROUTES.team_lead]: 'team_lead',
  [DASHBOARD_ROUTES.department_manager]: 'department_manager',
  [DASHBOARD_ROUTES.managing_director]: 'managing_director',
} as const;

export default function AppShell({
  children,
  user = PLACEHOLDER_USER,
  onSignOut,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const { user: currentUser, loading } = useCurrentUser();

  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);

  const menuOpen = menuOpenPath === pathname;
  const role = currentUser?.role;
  const handleSignOut = async () => {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Sign out failed (${response.status}).`);
    }

    router.replace('/login');
  };
  const signOut = onSignOut ?? handleSignOut;

  // Find whether the current URL is one of the role-specific dashboards.
  const requiredRole =
    DASHBOARD_ROLE_MAP[
      pathname as keyof typeof DASHBOARD_ROLE_MAP
    ];

  // A user is on the wrong dashboard if their role does not match.
  const wrongDashboard =
    !loading &&
    currentUser !== null &&
    requiredRole !== undefined &&
    currentUser.role !== requiredRole;

  // Redirect to the dashboard belonging to the authenticated role.
  useEffect(() => {
    if (wrongDashboard && currentUser) {
      router.replace(DASHBOARD_ROUTES[currentUser.role]);
    }
  }, [wrongDashboard, currentUser, router]);

  // Close the drawer when the user presses Escape.
  useEffect(() => {
    if (!menuOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpenPath(null);
      }
    };

    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  // Wait until authentication has been checked.
  if (loading) {
    return (
      <div className="shell">
        <p className="p-6 text-sm text-stone-600">
          Loading your account...
        </p>
      </div>
    );
  }

  // Do not render another role's dashboard while redirecting.
  if (wrongDashboard) {
    return (
      <div className="shell">
        <p className="p-6 text-sm text-stone-600">
          Redirecting to your dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="shell">
      <Topbar
        user={
          currentUser
            ? {
              name: currentUser.name,
              email: user.email,
            }
            : user
        }
        onSignOut={signOut}
        menuOpen={menuOpen}
        onToggleMenu={() =>
          setMenuOpenPath(menuOpen ? null : pathname)
        }
      />

      <Sidebar
      role={role}
      user={{
        name: currentUser?.name ?? user.name,
        role: currentUser?.role ?? 'User',
      }}
      open={menuOpen}
      onClose={() => setMenuOpenPath(null)}
      onSignOut={signOut}
    />

      <main className="content">
        <div className="content__inner">{children}</div>
      </main>
    </div>
  );
}
