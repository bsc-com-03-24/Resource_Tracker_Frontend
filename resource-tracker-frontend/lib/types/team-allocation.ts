export type Role = 'department_manager' | 'team_lead' | 'member';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string;
}

export interface Department {
  id: string;
  name: string;
  managerId: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  departmentId: string;
  status: 'planned' | 'active' | 'completed';
  memberIds: string[]; // individuals assigned directly to the project
}

export interface Team {
  id: string;
  name: string;
  departmentId: string;
  projectId: string | null; // null = not yet assigned to a project
  leadId: string;
  memberIds: string[];
}