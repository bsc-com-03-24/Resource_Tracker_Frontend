import { getTeams as fetchTeams } from '@/app/api/teamsApi';

export interface ProjectOption { id: string; name: string; department: string; teamId?: number }
export interface VendorOption { id: string; name: string }

// Project identifiers are sourced from the supported team response, which includes project memberships.
export async function getProjects(department?: string, teamId?: number): Promise<ProjectOption[]> {
  const page = await fetchTeams({ page: 0, size: 100, sort: 'name', direction: 'asc' });
  return page.content.filter(team => (teamId === undefined || team.id === teamId) && (!department || team.department?.name === department)).flatMap(team => team.projects.map(project => ({ id: String(project.id), name: project.name, department: team.department?.name ?? '', teamId: team.id })));
}

export function projectsForTeams(teams: Awaited<ReturnType<typeof fetchTeams>>['content'], department?: string, teamId?: number): ProjectOption[] {
  return teams
    .filter(team => (teamId === undefined || team.id === teamId) && (!department || team.department?.name === department))
    .flatMap(team => team.projects.map(project => ({ id: String(project.id), name: project.name, department: team.department?.name ?? '', teamId: team.id })));
}

// The documented API set has no vendor catalogue endpoint. Empty means the form must submit vendorId:null.
export async function getVendors(): Promise<VendorOption[]> { return []; }
