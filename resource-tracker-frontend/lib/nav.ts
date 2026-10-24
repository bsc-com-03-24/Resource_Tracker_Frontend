import type { Role } from './auth';

export type NavItem = {
  label: string;
  href: string;
  end?: boolean;
};

export const DASHBOARD_ROUTES: Record<Role, string> = {
  team_lead: '/dashboard/team-lead',
  line_manager: '/dashboard/line-manager',
  department_manager: '/dashboard/department',
  managing_director: '/dashboard/executive',
};

const commonPages: NavItem[] = [
  { label: 'Profile', href: '/profile' },
  { label: 'Requests', href: '/requests' },
  { label: 'Inventory', href: '/inventory' },
  { label: 'Notifications', href: '/Notifications' },
  { label: 'Audit Trail', href: '/app/audit-trail' },
  { label: 'Settings', href: '/settings' },

];

export const NAV: Record<Role, NavItem[]> = {
  team_lead: [
    { label: 'Dashboard', href: DASHBOARD_ROUTES.team_lead, end: true },
    ...commonPages,
  ],
  line_manager: [
    { label: 'Dashboard', href: DASHBOARD_ROUTES.line_manager, end: true },
    ...commonPages,
  ],
  department_manager: [
    { label: 'Dashboard', href: DASHBOARD_ROUTES.department_manager, end: true },
    ...commonPages,
  ],
  managing_director: [
    { label: 'Dashboard', href: DASHBOARD_ROUTES.managing_director, end: true },
    ...commonPages,
  ],
};

export function isRole(value: string): value is Role {
  return [
    'team_lead',
    'line_manager',
    'department_manager',
    'managing_director',
  ].includes(value);
}