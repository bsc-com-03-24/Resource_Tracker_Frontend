// Single source of truth for navigation and placeholder routes.
// Role keys are URL segments: /team-lead/..., /line-manager/..., etc.

export const ROLES = [
  'team-lead',
  'line-manager',
  'department-manager',
  'managing-director',
] as const;

export type Role = (typeof ROLES)[number];

export interface NavItem {
  /** Path under the role. ":name" segments match any value (e.g. "requests/:id"). */
  path: string;
  label: string;
  /** Hidden items are valid routes but get no sidebar link. */
  hidden?: boolean;
  /** Active only on an exact path match. */
  end?: boolean;
}

export const ROLE_LABELS: Record<Role, string> = {
  'team-lead': 'Team Lead',
  'line-manager': 'Line Manager',
  'department-manager': 'Department Manager',
  'managing-director': 'Managing Director',
};

export const NAV: Record<Role, NavItem[]> = {
  'team-lead': [
    { path: 'dashboard', label: 'My dashboard' },
    { path: 'requests', label: 'My requests', end: true },
    { path: 'requests/new', label: 'New request' },
    { path: 'resources', label: 'Team resources' },
    { path: 'requests/:id', label: 'Request details', hidden: true },
  ],
  'line-manager': [
    { path: 'dashboard', label: 'Pending approvals' },
    { path: 'requests', label: 'Assigned requests', end: true },
    { path: 'requests/:id', label: 'Request details', hidden: true },
    { path: 'fulfilment', label: 'Receiving' },
  ],
  'department-manager': [
    { path: 'dashboard', label: 'Department activity' },
    { path: 'requests', label: 'Requests', end: true },
    { path: 'requests/:id', label: 'Request details', hidden: true },
    { path: 'spending', label: 'Spending' },
  ],
  'managing-director': [
    { path: 'dashboard', label: 'Organisation overview' },
    { path: 'requests', label: 'All requests', end: true },
    { path: 'requests/:id', label: 'Request details', hidden: true },
    { path: 'spending', label: 'Spending' },
    { path: 'reports', label: 'Reports' },
    { path: 'audit-log', label: 'Audit log' },
  ],
};

/** Pages every role has; linked from the profile menu. */
export const SHARED_PAGES: NavItem[] = [{ path: 'profile', label: 'Your profile', hidden: true }];

export function isRole(value: string | undefined): value is Role {
  return !!value && (ROLES as readonly string[]).includes(value);
}

export function firstVisiblePath(role: Role): string {
  return (NAV[role].find((i) => !i.hidden) ?? NAV[role][0]).path;
}

export function findPage(role: Role, slug: string[]): NavItem | undefined {
  return [...NAV[role], ...SHARED_PAGES].find((item) => {
    const parts = item.path.split('/');
    return parts.length === slug.length && parts.every((p, i) => p.startsWith(':') || p === slug[i]);
  });
}
