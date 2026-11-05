import type { Department, Project, Team, User } from '@/lib/types/team-allocation';

export const departments: Department[] = [
  { id: 'dept-eng', name: 'Engineering', managerId: 'u1' },
];

export const users: User[] = [
  { id: 'u1', name: 'Lati jay jay', email: 'department@demo.com', role: 'department_manager', departmentId: 'dept-eng' },
  { id: 'u2', name: 'Chikondi Banda', email: 'chikondi@demo.com', role: 'team_lead', departmentId: 'dept-eng' },
  { id: 'u3', name: 'Tiwonge Phiri', email: 'tiwonge@demo.com', role: 'member', departmentId: 'dept-eng' },
  { id: 'u4', name: 'Mphatso Kamanga', email: 'mphatso@demo.com', role: 'member', departmentId: 'dept-eng' },
];

export const projects: Project[] = [
  { id: 'p1', name: 'Network Upgrade', description: 'Replace core switches', departmentId: 'dept-eng', status: 'active', memberIds: [] },
  { id: 'p2', name: 'Lab Refurbishment', description: 'Equip the new lab', departmentId: 'dept-eng', status: 'planned', memberIds: ['u4'] },
];

export const teams: Team[] = [
  { id: 't1', name: 'Infrastructure', departmentId: 'dept-eng', projectId: 'p1', leadId: 'u2', memberIds: ['u2', 'u3'] },
  { id: 't2', name: 'Support', departmentId: 'dept-eng', projectId: null, leadId: 'u3', memberIds: ['u3', 'u4'] },
];