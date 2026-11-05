import type { Role } from '../auth';

export type InventoryAction =
  | 'view'
  | 'search'
  | 'viewHistory'
  | 'allocate'
  | 'addResource'
  | 'editResource'
  | 'recordReturn';

type Rule = {
  actions: readonly InventoryAction[];
  resourceScope: 'all' | 'department';
  historyScope: 'all' | 'department' | 'own';
};

// The single place that says who can do what in Inventory.
// To change a privilege, edit it here. The server must enforce the same rules.
export const PERMISSIONS: Record<Role, Rule> = {
  member: {
    actions: ['view', 'search', 'viewHistory'],
    resourceScope: 'department',
    historyScope: 'own',
  },
  team_lead: {
    actions: ['view', 'search', 'viewHistory'],
    resourceScope: 'department',
    historyScope: 'own',
  },
  line_manager: {
    actions: ['view', 'search', 'viewHistory', 'allocate', 'recordReturn'],
    resourceScope: 'all',
    historyScope: 'all',
  },
  department_manager: {
    actions: ['view', 'search', 'viewHistory'],
    resourceScope: 'department',
    historyScope: 'department',
  },
  managing_director: {
    actions: [
      'view',
      'search',
      'viewHistory',
      'addResource',
      'editResource',
      'recordReturn',
    ],
    resourceScope: 'all',
    historyScope: 'all',
  },
};

export const ROLE_LABELS: Record<Role, string> = {
  member: 'Member',
  team_lead: 'Team Lead',
  line_manager: 'Line Manager',
  department_manager: 'Department Manager',
  managing_director: 'Managing Director',
};

export function can(role: Role, action: InventoryAction): boolean {
  return PERMISSIONS[role].actions.includes(action);
}
