type Role = 'admin' | 'team_lead' | 'department_manager' | 'managing_director';

const names: Record<Role, string> = {
  admin: 'Administrator',
  team_lead: 'Team Lead',
  department_manager: 'Department Manager',
  managing_director: 'Managing Director',
};