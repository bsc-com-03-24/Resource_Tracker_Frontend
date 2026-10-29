'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  departments as seedDepartments,
  projects as seedProjects,
  teams as seedTeams,
  users as seedUsers,
} from '@/lib/mock/team-allocation';
import type { Department, Project, Team, User } from '@/lib/types/team-allocation';

type Result = { ok: true } | { ok: false; error: string };
const ok: Result = { ok: true };
const fail = (error: string): Result => ({ ok: false, error });

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

type NewProject = Pick<Project, 'name' | 'description' | 'departmentId'> & {
  status?: Project['status'];
};
type NewTeam = Pick<Team, 'name' | 'departmentId' | 'leadId'>;

interface TeamAllocationStore {
  departments: Department[];
  users: User[];
  projects: Project[];
  teams: Team[];

  // requirement 1
  createProject: (input: NewProject) => Project;
  updateProject: (
    id: string,
    patch: Partial<Pick<Project, 'name' | 'description' | 'status'>>
  ) => void;
  deleteProject: (id: string) => void;

  // requirement 2
  createTeam: (input: NewTeam) => Result;
  updateTeam: (id: string, patch: Partial<Pick<Team, 'name'>>) => void;
  deleteTeam: (id: string) => void;

  // requirement 4
  assignUserToTeam: (teamId: string, userId: string) => Result;
  removeUserFromTeam: (teamId: string, userId: string) => Result;

  // requirements 3, 5, 8
  assignProjectToTeam: (teamId: string, projectId: string | null) => Result;
  assignUserToProject: (projectId: string, userId: string) => Result;
  removeUserFromProject: (projectId: string, userId: string) => void;

  // requirement 7
  getTeamsForUser: (userId: string) => Team[];
}

const TeamAllocationContext = createContext<TeamAllocationStore | null>(null);

export function TeamAllocationProvider({ children }: { children: ReactNode }) {
  const [departments] = useState<Department[]>(seedDepartments);
  const [users] = useState<User[]>(seedUsers);
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [teams, setTeams] = useState<Team[]>(seedTeams);

  const store: TeamAllocationStore = {
    departments,
    users,
    projects,
    teams,

    createProject: (input) => {
      const project: Project = {
        id: newId('p'),
        name: input.name,
        description: input.description,
        departmentId: input.departmentId,
        status: input.status ?? 'planned',
        memberIds: [],
      };
      setProjects((prev) => [...prev, project]);
      return project;
    },

    updateProject: (id, patch) =>
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p))),

    deleteProject: (id) => {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      // teams on this project become unassigned rather than pointing at nothing
      setTeams((prev) => prev.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)));
    },

    createTeam: (input) => {
      const lead = users.find((u) => u.id === input.leadId);
      if (!lead) return fail('Team lead not found.');
      if (lead.departmentId !== input.departmentId) {
        return fail('Team lead must belong to the same department as the team.');
      }
      const team: Team = {
        id: newId('t'),
        name: input.name,
        departmentId: input.departmentId,
        projectId: null,
        leadId: input.leadId,
        memberIds: [input.leadId], // the lead is always a member
      };
      setTeams((prev) => [...prev, team]);
      return ok;
    },

    updateTeam: (id, patch) =>
      setTeams((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t))),

    deleteTeam: (id) => setTeams((prev) => prev.filter((t) => t.id !== id)),

    assignUserToTeam: (teamId, userId) => {
      const team = teams.find((t) => t.id === teamId);
      const user = users.find((u) => u.id === userId);
      if (!team || !user) return fail('Team or user not found.');
      if (user.departmentId !== team.departmentId) {
        return fail('This user belongs to a different department.');
      }
      if (team.memberIds.includes(userId)) return fail('User is already in this team.');
      setTeams((prev) =>
        prev.map((t) => (t.id === teamId ? { ...t, memberIds: [...t.memberIds, userId] } : t))
      );
      return ok;
    },

    removeUserFromTeam: (teamId, userId) => {
      const team = teams.find((t) => t.id === teamId);
      if (!team) return fail('Team not found.');
      if (team.leadId === userId) return fail('Change the team lead before removing them.');
      setTeams((prev) =>
        prev.map((t) =>
          t.id === teamId ? { ...t, memberIds: t.memberIds.filter((id) => id !== userId) } : t
        )
      );
      return ok;
    },

    assignProjectToTeam: (teamId, projectId) => {
      const team = teams.find((t) => t.id === teamId);
      if (!team) return fail('Team not found.');
      if (projectId !== null) {
        const project = projects.find((p) => p.id === projectId);
        if (!project) return fail('Project not found.');
        if (project.departmentId !== team.departmentId) {
          return fail('The project and the team must be in the same department.');
        }
      }
      setTeams((prev) => prev.map((t) => (t.id === teamId ? { ...t, projectId } : t)));
      return ok;
    },

    assignUserToProject: (projectId, userId) => {
      const project = projects.find((p) => p.id === projectId);
      const user = users.find((u) => u.id === userId);
      if (!project || !user) return fail('Project or user not found.');
      if (user.departmentId !== project.departmentId) {
        return fail('This user belongs to a different department.');
      }
      if (project.memberIds.includes(userId)) return fail('User is already on this project.');
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, memberIds: [...p.memberIds, userId] } : p))
      );
      return ok;
    },

    removeUserFromProject: (projectId, userId) =>
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, memberIds: p.memberIds.filter((id) => id !== userId) } : p
        )
      ),

    getTeamsForUser: (userId) => teams.filter((t) => t.memberIds.includes(userId)),
  };

  return <TeamAllocationContext.Provider value={store}>{children}</TeamAllocationContext.Provider>;
}

export function useTeamAllocation() {
  const ctx = useContext(TeamAllocationContext);
  if (!ctx) {
    throw new Error('useTeamAllocation must be used inside <TeamAllocationProvider>');
  }
  return ctx;
}