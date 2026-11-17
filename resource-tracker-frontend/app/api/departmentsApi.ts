export type DepartmentRecord = {
  id: number;
  name: string;
  description: string | null;
  status: string;
  manager: { id: number; name: string } | null;
};

export type DepartmentFilters = {
  search?: string; page?: number; size?: number;
  sort?: 'id' | 'name' | 'status'; direction?: 'asc' | 'desc'; active?: boolean;
};
export type DepartmentPage = {
  content: DepartmentRecord[]; page: number; size: number;
  totalElements: number; totalPages: number;
};

export class DepartmentApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); this.name = 'DepartmentApiError'; }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseDepartment(value: unknown): DepartmentRecord {
  if (!record(value) || typeof value.id !== 'number' || typeof value.name !== 'string') {
    throw new Error('The API returned an invalid department record.');
  }
  const manager = record(value.manager) && typeof value.manager.id === 'number' && typeof value.manager.name === 'string'
    ? { id: value.manager.id, name: value.manager.name } : null;
  return {
    id: value.id, name: value.name,
    description: typeof value.description === 'string' ? value.description : null,
    status: typeof value.status === 'string' ? value.status : (value.active === true ? 'ACTIVE' : 'INACTIVE'),
    manager,
  };
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(`/api/v1${path}`, {
    ...init, credentials: 'same-origin', cache: 'no-store',
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
  });
  const text = await response.text();
  let body: unknown;
  try { body = text ? JSON.parse(text) : undefined; } catch { body = undefined; }
  if (!response.ok) {
    const message = record(body) && typeof body.message === 'string' ? body.message : record(body) && typeof body.error === 'string' ? body.error : ({ 400: 'The department details are invalid.', 401: 'Authentication is required. Sign in again.', 403: 'Your account is not permitted to manage departments.', 404: 'Department not found.', 409: 'A department with that name already exists.' }[response.status] ?? `Department request failed (${response.status}).`);
    throw new DepartmentApiError(message, response.status);
  }
  return body;
}

export async function getDepartments(filters: DepartmentFilters = {}): Promise<DepartmentPage> {
  const query = new URLSearchParams({
    page: String(Math.max(0, Math.floor(filters.page ?? 0))),
    size: String(Math.min(100, Math.max(1, Math.floor(filters.size ?? 20)))),
    sort: filters.sort ?? 'name', direction: filters.direction ?? 'asc',
  });
  if (filters.search?.trim()) query.set('search', filters.search.trim());
  if (filters.active !== undefined) query.set('active', String(filters.active));
  const result = await request(`/departments?${query}`);
  if (!record(result) || !Array.isArray(result.content) || typeof result.page !== 'number' || typeof result.size !== 'number' || typeof result.totalElements !== 'number' || typeof result.totalPages !== 'number') throw new Error('The API returned an invalid departments page.');
  return { content: result.content.map(parseDepartment), page: result.page, size: result.size, totalElements: result.totalElements, totalPages: result.totalPages };
}

export async function getAllDepartments(): Promise<DepartmentRecord[]> {
  const first = await getDepartments({ page: 0, size: 100, sort: 'name', direction: 'asc' });
  if (first.totalPages <= 1) return first.content;
  const remaining = await Promise.all(
    Array.from({ length: first.totalPages - 1 }, (_, index) =>
      getDepartments({ page: index + 1, size: 100, sort: 'name', direction: 'asc' })
    )
  );
  return [...first.content, ...remaining.flatMap(page => page.content)];
}

export async function getDepartment(id: number): Promise<DepartmentRecord> {
  return parseDepartment(await request(`/departments/${id}`));
}

export async function createDepartment(input: { name: string; description: string }): Promise<DepartmentRecord> {
  return parseDepartment(await request('/departments', { method: 'POST', body: JSON.stringify({ name: input.name.trim(), description: input.description.trim() }) }));
}

export async function updateDepartment(
  id: number,
  input: { name?: string; description?: string; active?: boolean; managerId?: number | null },
): Promise<DepartmentRecord> {
  const body: Record<string, unknown> = {};
  if (input.name !== undefined) body.name = input.name.trim();
  if (input.description !== undefined) body.description = input.description.trim();
  if (input.active !== undefined) body.active = input.active;
  if (input.managerId !== undefined) body.managerId = input.managerId;
  return parseDepartment(await request(`/departments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  }));
}
