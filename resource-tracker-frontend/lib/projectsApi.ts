export type Project = {
  id: number;
  name: string;
  code: string;
  department: { id: number; name: string };
  startDate: string;
  endDate: string | null;
  active: boolean;
};

export type ProjectPage = {
  content: Project[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type ProjectFilters = {
  search?: string;
  page?: number;
  size?: number;
  sort?: 'name' | 'code' | 'startDate' | 'endDate' | 'active' | 'createdAt';
  direction?: 'asc' | 'desc';
  departmentId?: number;
  active?: boolean;
  startFrom?: string;
  startTo?: string;
};

export type ProjectInput = {
  name: string;
  departmentId: number;
  startDate: string;
  endDate: string | null;
};
export type CreateProjectInput = ProjectInput & { code: string };
export type UpdateProjectInput = ProjectInput & { active?: boolean };

export function generateProjectCode(): string {
  const suffix = crypto.randomUUID().replace(/-/g, '').slice(0, 17).toUpperCase();
  return `PRJ${suffix}`;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

function parseProject(value: unknown): Project {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.name !== 'string' ||
    typeof value.code !== 'string' ||
    !isRecord(value.department) ||
    typeof value.department.id !== 'number' ||
    typeof value.department.name !== 'string' ||
    typeof value.startDate !== 'string' ||
    typeof value.active !== 'boolean'
  ) {
    throw new Error('The API returned an invalid project record.');
  }
  return {
    id: value.id,
    name: value.name,
    code: value.code,
    department: { id: value.department.id, name: value.department.name },
    startDate: value.startDate,
    endDate: typeof value.endDate === 'string' ? value.endDate : null,
    active: value.active,
  };
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      Accept: 'application/json',
      ...init?.headers,
    },
  });
  const text = await response.text();
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }
  if (!response.ok) {
    const message = isRecord(body) && typeof body.message === 'string'
      ? body.message
      : `Project request failed (${response.status}).`;
    throw new Error(message);
  }
  return body;
}

export async function getProjects(filters: ProjectFilters = {}): Promise<ProjectPage> {
  const query = new URLSearchParams({
    page: String(Math.max(0, Math.floor(filters.page ?? 0))),
    size: String(Math.min(100, Math.max(1, Math.floor(filters.size ?? 20)))),
    sort: filters.sort ?? 'name',
    direction: filters.direction ?? 'asc',
  });
  for (const key of ['search', 'departmentId', 'active', 'startFrom', 'startTo'] as const) {
    const value = filters[key];
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const result = await request(`/projects?${query}`);
  if (
    !isRecord(result) || !Array.isArray(result.content) ||
    typeof result.page !== 'number' || typeof result.size !== 'number' ||
    typeof result.totalElements !== 'number' || typeof result.totalPages !== 'number'
  ) throw new Error('The API returned an invalid projects page.');
  return {
    content: result.content.map(parseProject),
    page: result.page,
    size: result.size,
    totalElements: result.totalElements,
    totalPages: result.totalPages,
  };
}

export async function getProject(id: number): Promise<Project> {
  return parseProject(await request(`/projects/${id}`));
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  return parseProject(await request('/projects', {
    method: 'POST',
    body: JSON.stringify(input),
  }));
}

export async function updateProject(id: number, input: UpdateProjectInput): Promise<Project> {
  return parseProject(await request(`/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  }));
}
