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

export async function getVendors(): Promise<VendorOption[]> {
  const response = await fetch('/api/v1/vendors', {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  const responseText = await response.text();
  let body: unknown;
  try {
    body = responseText ? JSON.parse(responseText) : undefined;
  } catch {
    throw new Error('The API returned invalid vendor data.');
  }
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'message' in body &&
      typeof body.message === 'string'
        ? body.message
        : typeof body === 'object' && body !== null && 'error' in body &&
            typeof body.error === 'string'
          ? body.error
        : `Unable to load vendors (${response.status}).`;
    throw new Error(message);
  }

  const records = Array.isArray(body)
    ? body
    : typeof body === 'object' &&
        body !== null &&
        'content' in body &&
        Array.isArray(body.content)
      ? body.content
      : null;
  if (!records) {
    throw new Error('The API returned an invalid vendor list.');
  }

  return records.map((value): VendorOption => {
    if (
      typeof value !== 'object' ||
      value === null ||
      !('id' in value) ||
      !('name' in value)
    ) {
      throw new Error('The API returned an invalid vendor record.');
    }
    const vendor = value as { id: unknown; name: unknown };
    if (
      (typeof vendor.id !== 'number' && typeof vendor.id !== 'string') ||
      !String(vendor.id).trim() ||
      typeof vendor.name !== 'string' ||
      !vendor.name.trim()
    ) {
      throw new Error('The API returned an invalid vendor record.');
    }
    return { id: String(vendor.id), name: vendor.name.trim() };
  });
}
