
import type { Role } from './auth';

export type NavItem = {
  label: string;
  href: string;
  end?: boolean;
};

export const DASHBOARD_ROUTES: Record<Role, string> = {
  admin: '/dashboard/Admin',
  team_lead: '/dashboard/team-lead',
  department_manager: '/dashboard/department',
  managing_director: '/dashboard/executive',
};

export const NAV: Record<Role, NavItem[]> = {
  admin: [
    { label: 'Dashboard', href: DASHBOARD_ROUTES.admin, end: true },
    { label: 'Users', href: '/users' },
    { label: 'Audit Trail', href: '/audit-trail' },
    { label: 'Settings', href: '/settings' },
    { label: 'teams', href: '/teams' },
  ],

  team_lead: [
    { label: 'Dashboard', href: DASHBOARD_ROUTES.team_lead, end: true },
    { label: 'Profile', href: '/profile' },
    { label: 'Requests', href: '/requests' },
    { label: 'Inventory', href: '/inventory' },
    { label: 'Notifications', href: '/Notifications' },
    { label: 'Settings', href: '/settings' },
    { label: 'projects', href: '/projects' },
    { label: 'teams', href: '/teams' },
  ],

  department_manager: [
    { label: 'Dashboard', href: DASHBOARD_ROUTES.department_manager, end: true },
    { label: 'Profile', href: '/profile' },
    { label: 'Requests', href: '/requests' },
    { label: 'Inventory', href: '/inventory' },
    { label: 'Notifications', href: '/Notifications' },
    { label: 'Settings', href: '/settings' },
    { label: 'projects', href: '/projects' },
    { label: 'teams', href: '/teams' },
    { label: 'departments', href: '/departments' },
  ],

  managing_director: [
    { label: 'Dashboard', href: DASHBOARD_ROUTES.managing_director, end: true },
    { label: 'Profile', href: '/profile' },
    { label: 'Requests', href: '/requests' },
    { label: 'Inventory', href: '/inventory' },
    { label: 'Notifications', href: '/Notifications' },
    { label: 'Audit Trail', href: '/audit-trail' },
    { label: 'Settings', href: '/settings' },
    { label: 'projects', href: '/projects' },
    { label: 'teams', href: '/teams' },
    { label: 'departments', href: '/departments' },
  ],
};

export function isRole(value: string): value is Role {
  return [
    'admin',
    'team_lead',
    'department_manager',
    'managing_director',
  ].includes(value);
}
