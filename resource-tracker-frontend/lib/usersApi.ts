export type ManagedRole =
  | 'MEMBER'
  | 'TEAM_LEAD'
  | 'DEPARTMENT_MANAGER'
  | 'MANAGING_DIRECTOR';

export type ManagedUser = {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: string;
  department: { id: number; name: string } | null;
  teamIds: number[];
  teamNames: string[];
  active: boolean;
  passwordSet: boolean;
};

export type UserDirectoryEntry = {
  id: number;
  name: string;
  email: string;
  department: string;
  teams: string[];
  projects: string[];
};

export type DepartmentOption = {
  id: number;
  name: string;
};

export type TeamOption = {
  id: number;
  name: string;
  departmentId: number;
  projects: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseUser(value: unknown): ManagedUser {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.username !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.role !== 'string'
  ) {
    throw new Error('The API returned an invalid user record.');
  }

  const department =
    isRecord(value.department) &&
    typeof value.department.id === 'number' &&
    typeof value.department.name === 'string'
      ? { id: value.department.id, name: value.department.name }
      : null;

  return {
    id: value.id,
    username: value.username,
    fullName:
      typeof value.fullName === 'string' ? value.fullName : value.username,
    email: value.email,
    role: value.role,
    department,
    teamIds: Array.isArray(value.teamIds)
      ? value.teamIds.filter((id): id is number => typeof id === 'number')
      : [],
    teamNames: Array.isArray(value.teamNames)
      ? value.teamNames.filter((name): name is string => typeof name === 'string')
      : [],
    active: value.active === true,
    passwordSet: value.passwordSet === true,
  };
}

function parseDepartment(value: unknown): DepartmentOption {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.name !== 'string'
  ) {
    throw new Error('The API returned an invalid department record.');
  }
  return { id: value.id, name: value.name };
}

function parseTeam(value: unknown): TeamOption {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.name !== 'string'
  ) {
    throw new Error('The API returned an invalid team record.');
  }

  const departmentId =
    isRecord(value.department) && typeof value.department.id === 'number'
      ? value.department.id
      : 0;
  const projects = Array.isArray(value.projects)
    ? value.projects.flatMap((project) =>
        isRecord(project) && typeof project.name === 'string'
          ? [project.name]
          : []
      )
    : [];

  return { id: value.id, name: value.name, departmentId, projects };
}

async function apiRequest(
  path: string,
  init?: RequestInit
): Promise<unknown> {
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message =
      isRecord(body) && typeof body.message === 'string'
        ? body.message
        : `The API request failed (${response.status}).`;
    const details =
      isRecord(body) && Array.isArray(body.details)
        ? body.details.filter(
            (detail): detail is string => typeof detail === 'string'
          )
        : [];
    throw new Error(
      details.length ? `${message} ${details.join(' ')}` : message
    );
  }

  if (response.status === 204) return undefined;
  return response.json();
}

async function getPaged<T>(
  resource: string,
  parseItem: (value: unknown) => T,
  filters: Record<string, string> = {}
): Promise<T[]> {
  const items: T[] = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages) {
    const query = new URLSearchParams({
      page: String(page),
      size: '100',
      direction: 'asc',
      ...filters,
    });
    const result = await apiRequest(`/${resource}?${query}`);
    if (
      !isRecord(result) ||
      !Array.isArray(result.content) ||
      typeof result.totalPages !== 'number'
    ) {
      throw new Error(`The API returned an invalid ${resource} page.`);
    }

    totalPages = result.totalPages;
    items.push(...result.content.map(parseItem));
    page += 1;
  }

  return items;
}

export function getUsers(): Promise<ManagedUser[]> {
  return getPaged('users', parseUser);
}

export function getDepartments(): Promise<DepartmentOption[]> {
  return getPaged('departments', parseDepartment, { active: 'true' });
}

export function getTeams(): Promise<TeamOption[]> {
  return getPaged('teams', parseTeam, { isActive: 'true' });
}

export async function getUserDirectory(): Promise<UserDirectoryEntry[]> {
  const [users, teams] = await Promise.all([getUsers(), getTeams()]);

  return users.filter((user) => user.active).map((user) => {
    const userTeams = teams.filter(
      (team) =>
        user.teamIds.includes(team.id) ||
        user.teamNames.some((name) => name.toLowerCase() === team.name.toLowerCase())
    );
    const teamNames = user.teamNames.length
      ? user.teamNames
      : userTeams.map((team) => team.name);
    const projects = Array.from(
      new Set(userTeams.flatMap((team) => team.projects))
    );

    return {
      id: user.id,
      name: user.fullName,
      email: user.email,
      department: user.department?.name ?? '—',
      teams: teamNames,
      projects,
    };
  });
}

export type CreateUserInput = {
  name: string;
  email: string;
  role: ManagedRole;
  departmentId?: number;
  teamIds: number[];
};

export async function createUser(input: CreateUserInput): Promise<ManagedUser> {
  const body: Record<string, unknown> = {
    username: input.name.trim(),
    email: input.email.trim(),
    role: input.role,
    teamIds: input.teamIds,
  };
  if (input.departmentId !== undefined) body.departmentId = input.departmentId;

  const result = await apiRequest('/users', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return parseUser(result);
}

export async function updateUserRole(
  id: number,
  role: ManagedRole
): Promise<ManagedUser> {
  return parseUser(
    await apiRequest(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    })
  );
}

export async function setUserActive(
  id: number,
  active: boolean
): Promise<ManagedUser> {
  return parseUser(
    await apiRequest(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ active }),
    })
  );
}

export async function resendUserSetup(id: number): Promise<void> {
  await apiRequest(`/users/${id}/resend-setup`, {
    method: 'POST',
  });
}

export async function requestPasswordCode(email: string): Promise<void> {
  await apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function setPassword(code: string, password: string): Promise<void> {
  await apiRequest('/auth/set-password', {
    method: 'POST',
    body: JSON.stringify({ code, password }),
  });
}
