import type {
  ManagedUser,
  UsersFilters,
  UsersPageResponse,
} from '@/types/users';

export type { ManagedUser } from '@/types/users';

export type ManagedRole =
  | 'TEAM_LEAD'
  | 'DEPARTMENT_MANAGER'
  | 'MANAGING_DIRECTOR';

export type CreatableRole = ManagedRole | 'MEMBER';

export type UserRole = 'ADMIN' | 'MEMBER' | ManagedRole;

const USER_ROLES: readonly UserRole[] = [
  'ADMIN',
  'MEMBER',
  'TEAM_LEAD',
  'DEPARTMENT_MANAGER',
  'MANAGING_DIRECTOR',
];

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

export class UserApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'UserApiError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseUserRole(value: unknown): UserRole | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toUpperCase().replace(/^ROLE_/, '');
  return USER_ROLES.find((role) => role === normalized) ?? null;
}

function parseUser(value: unknown): ManagedUser {
  if (!isRecord(value)) {
    throw new Error('The API returned an invalid user record.');
  }

  const role = parseUserRole(value.role);
  if (!role) {
    throw new Error('The API returned an invalid user record (role).');
  }

  const problems: string[] = [];
  if (typeof value.id !== 'number') problems.push('id');
  if (typeof value.username !== 'string') problems.push('username');
  if (typeof value.email !== 'string') problems.push('email');
  const normalizedRole = typeof value.role === 'string' ? value.role.toUpperCase() : '';
  if (!USER_ROLES.includes(normalizedRole as UserRole)) problems.push('role');
  if (value.fullName !== undefined && value.fullName !== null && typeof value.fullName !== 'string') problems.push('fullName');
  if (value.department !== undefined && value.department !== null && (!isRecord(value.department) || typeof value.department.id !== 'number' || typeof value.department.name !== 'string')) problems.push('department');
  if (value.teamIds !== undefined && value.teamIds !== null && (!Array.isArray(value.teamIds) || !value.teamIds.every((id) => typeof id === 'number'))) problems.push('teamIds');
  if (value.teamNames !== undefined && value.teamNames !== null && (!Array.isArray(value.teamNames) || !value.teamNames.every((name) => typeof name === 'string'))) problems.push('teamNames');
  if (value.active !== undefined && value.active !== null && typeof value.active !== 'boolean') problems.push('active');
  if (value.passwordSet !== undefined && value.passwordSet !== null && typeof value.passwordSet !== 'boolean') problems.push('passwordSet');
  if (problems.length) throw new Error(`The API returned an invalid user record (${problems.join(', ')}).`);

  const department = isRecord(value.department) &&
      typeof value.department.id === 'number' &&
      typeof value.department.name === 'string'
    ? { id: value.department.id, name: value.department.name }
    : null;
  const teams = Array.isArray(value.teams)
    ? value.teams.filter(
        (team): team is Record<string, unknown> =>
          isRecord(team) && typeof team.id === 'number' && typeof team.name === 'string'
      )
    : [];
  const teamIds = Array.isArray(value.teamIds)
    ? value.teamIds.filter((id): id is number => typeof id === 'number')
    : teams.map((team) => team.id as number);
  const teamNames = Array.isArray(value.teamNames)
    ? value.teamNames.filter((name): name is string => typeof name === 'string')
    : teams.map((team) => team.name as string);
  const firstName = typeof value.firstName === 'string' ? value.firstName : '';
  const lastName = typeof value.lastName === 'string' ? value.lastName : '';

  return {
    id: value.id as number,
    username: value.username as string,
    fullName: typeof value.fullName === 'string' && value.fullName.trim()
      ? value.fullName
      : [firstName, typeof value.middleName === 'string' ? value.middleName : '', lastName]
          .filter(Boolean).join(' ') || value.username as string,
    firstName,
    middleName: typeof value.middleName === 'string' ? value.middleName : null,
    lastName,
    position: typeof value.position === 'string' ? value.position : null,
    phone: typeof value.phone === 'string' ? value.phone : null,
    address: typeof value.address === 'string' ? value.address : null,
    title: typeof value.title === 'string' ? value.title : null,
    email: value.email as string,
    role: normalizedRole as UserRole,
    department,
    teamIds,
    teamNames,
    active: typeof value.active === 'boolean' ? value.active : null,
    passwordSet: typeof value.passwordSet === 'boolean' ? value.passwordSet : null,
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

  const departmentId = isRecord(value.department) && typeof value.department.id === 'number'
    ? value.department.id
    : typeof value.departmentId === 'number'
      ? value.departmentId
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
    const bodyText = await response.text().catch(() => '');
    let body: unknown = null;
    try {
      body = bodyText ? JSON.parse(bodyText) : null;
    } catch {
      body = null;
    }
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
    throw new UserApiError(
      details.length ? `${message} ${details.join(' ')}` : message,
      response.status
    );
  }

  const responseText = await response.text();
  if (!responseText) return undefined;
  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    throw new Error('The API returned an invalid JSON response.');
  }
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

export async function getUsers(
  filters: UsersFilters = {}
): Promise<UsersPageResponse> {
  const query = new URLSearchParams({
    page: String(Math.max(0, Math.floor(filters.page ?? 0))),
    size: String(Math.min(100, Math.max(1, Math.floor(filters.size ?? 20)))),
    sort: filters.sort ?? 'username',
    direction: filters.direction ?? 'asc',
  });
  if (filters.search?.trim()) query.set('search', filters.search.trim());

  const result = await apiRequest(`/users?${query}`);
  const page = isRecord(result) ? result.page : undefined;
  if (
    !isRecord(result) ||
    !Array.isArray(result.content) ||
    typeof page !== 'number' ||
    typeof result.size !== 'number' ||
    typeof result.totalElements !== 'number' ||
    typeof result.totalPages !== 'number'
  ) {
    throw new Error('The API returned an invalid users page.');
  }
  return {
    content: result.content.map(parseUser),
    page,
    size: result.size,
    totalElements: result.totalElements,
    totalPages: result.totalPages,
  };
}

async function getAllUsers(): Promise<ManagedUser[]> {
  const first = await getUsers({ page: 0, size: 100 });
  if (first.totalPages <= 1) return first.content;
  const rest = await Promise.all(
    Array.from({ length: first.totalPages - 1 }, (_, index) =>
      getUsers({ page: index + 1, size: 100 })
    )
  );
  return [...first.content, ...rest.flatMap((page) => page.content)];
}

export async function getDepartmentUsers(
  departmentId: number,
): Promise<ManagedUser[]> {
  const users = await getAllUsers();
  return users
    .filter(
      (user) =>
        user.active === true && user.department?.id === departmentId,
    )
    .sort((left, right) =>
      left.fullName.localeCompare(right.fullName, undefined, {
        sensitivity: 'base',
      }),
    );
}

export function getDepartments(): Promise<DepartmentOption[]> {
  return getPaged('departments', parseDepartment, { active: 'true' });
}

export function getTeams(): Promise<TeamOption[]> {
  return getPaged('teams', parseTeam, { isActive: 'true' });
}

export async function getUserDirectory(): Promise<UserDirectoryEntry[]> {
  const [users, teams] = await Promise.all([getAllUsers(), getTeams()]);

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
  username: string;
  email: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  position?: string;
  phone?: string;
  address?: string;
  title?: string;
  role: CreatableRole;
  departmentId?: number;
  teamIds: number[];
};

export async function createUser(input: CreateUserInput): Promise<ManagedUser> {
  const body: {
    username: string;
    email: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    position?: string;
    phone?: string;
    address?: string;
    title?: string;
    role: CreatableRole;
    departmentId?: number;
    teamIds?: number[];
  } = {
    username: input.username.trim(),
    email: input.email.trim(),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    role: input.role,
  };
  for (const key of ['middleName', 'position', 'phone', 'address', 'title'] as const) {
    const value = input[key]?.trim();
    if (value) body[key] = value;
  }
  if (input.departmentId !== undefined) {
    body.departmentId = input.departmentId;
  }
  if (input.teamIds.length > 0) {
    body.teamIds = input.teamIds;
  }

  const result = await apiRequest('/users', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return parseUser(result);
}

export type UpdateUserInput = {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  position?: string;
  phone?: string;
  address?: string;
  title?: string;
  active?: boolean;
  role?: ManagedRole;
};

export async function updateUser(
  id: number,
  input: UpdateUserInput
): Promise<ManagedUser> {
  return parseUser(
    await apiRequest(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    })
  );
}

export async function updateUserRole(
  id: number,
  role: ManagedRole
): Promise<ManagedUser> {
  return updateUser(id, { role });
}

export async function setUserActive(
  id: number,
  active: boolean
): Promise<ManagedUser> {
  return updateUser(id, { active });
}

export async function resendUserSetup(id: number): Promise<ManagedUser> {
  return parseUser(await apiRequest(`/users/${id}/resend-setup`, {
    method: 'POST',
  }));
}

export async function requestPasswordCode(email: string): Promise<{ message: string }> {
  const result = await apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  if (!isRecord(result) || typeof result.message !== 'string') throw new Error('The API returned an invalid password reset response.');
  return { message: result.message };
}

export async function resendPasswordCode(email: string): Promise<{ message: string }> {
  return requestPasswordCode(email);
}

export async function setPassword(
  code: string,
  password: string
): Promise<{ passwordSet: true }> {
  if (!/^\d{8}$/.test(code)) {
    throw new Error('Enter the eight-digit password setup code.');
  }
  const result = await apiRequest('/auth/password', {
    method: 'POST',
    body: JSON.stringify({ code, newPassword: password }),
  });
  if (!isRecord(result) || result.passwordSet !== true) {
    throw new Error('The API did not confirm that the password was set.');
  }
  return { passwordSet: true };
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const result = await apiRequest('/auth/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  if (!isRecord(result) || result.passwordSet !== true) throw new Error('The API did not confirm that the password was changed.');
}
