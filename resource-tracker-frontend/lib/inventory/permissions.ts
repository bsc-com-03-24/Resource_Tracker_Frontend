import type { Role } from '../auth';

export type InventoryRole = 'team_lead' | 'department_manager' | 'managing_director';

export type InventoryAction =
  | 'view'
  | 'search'
  | 'viewHistory'
  | 'addResource'
  | 'editResource'
  | 'allocate'
  | 'recordReturn';

type Rule = {
  actions: readonly InventoryAction[];
  resourceScope: 'all' | 'department';
  historyScope: 'all' | 'department' | 'own';
};

// The single place that says who can do what in Inventory.
// To change a privilege, edit it here. The server must enforce the same rules.
export const PERMISSIONS: Record<Role, Rule> = {
  admin: {
    actions: ['view', 'search', 'viewHistory'],
    resourceScope: 'all',
    historyScope: 'all',
  },
  team_lead: {
    actions: ['view', 'search', 'viewHistory'],
    resourceScope: 'department',
    historyScope: 'own',
  },
  department_manager: {
    actions: ['view', 'search', 'viewHistory', 'editResource'],
    resourceScope: 'department',
    historyScope: 'department',
  },
  managing_director: {
    actions: [
      'view',
      'search',
      'viewHistory',
      'addResource',
      'recordReturn',
    ],
    resourceScope: 'all',
    historyScope: 'all',
  },
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  team_lead: 'Team Lead',
  department_manager: 'Department Manager',
  managing_director: 'Managing Director',
};

export function inventoryRole(role: Role): InventoryRole {
  return role === 'admin' ? 'team_lead' : role;
}

export function inventoryRoleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

export function can(role: Role, action: InventoryAction): boolean {
  return PERMISSIONS[inventoryRole(role)].actions.includes(action);
}
