export type Project = { id: string; name: string; code: string; departmentId: number; departmentName: string; startDate: string; endDate: string; active: boolean };
export type ProjectFilters = { search?: string; page?: number; size?: number; sort?: 'name' | 'code' | 'startDate' | 'endDate' | 'active' | 'createdAt'; direction?: 'asc' | 'desc'; departmentId?: number; active?: boolean; startFrom?: string; startTo?: string };
export type ProjectPage = { content: Project[]; page: number; size: number; totalElements: number; totalPages: number };
const record = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(`/api/v1/projects${path}`, { ...init, credentials: 'same-origin', cache: 'no-store', headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers } });
  const body = await response.json().catch(() => null) as unknown;
  if (!response.ok) throw new Error(record(body) && typeof body.message === 'string' ? body.message : `Projects request failed (${response.status}).`);
  return body;
}
function parseProject(value: unknown): Project {
  if (!record(value) || (typeof value.id !== 'number' && typeof value.id !== 'string') || typeof value.name !== 'string') throw new Error('The API returned an invalid project.');
  const department = record(value.department) ? value.department : null;
  return { id: String(value.id), name: value.name, code: typeof value.code === 'string' ? value.code : '', departmentId: typeof value.departmentId === 'number' ? value.departmentId : typeof department?.id === 'number' ? department.id : 0, departmentName: typeof department?.name === 'string' ? department.name : '', startDate: typeof value.startDate === 'string' ? value.startDate.slice(0, 10) : '', endDate: typeof value.endDate === 'string' ? value.endDate.slice(0, 10) : '', active: typeof value.active === 'boolean' ? value.active : value.isActive === true };
}
export async function getProjects(filters: ProjectFilters = {}): Promise<ProjectPage> {
  const params = new URLSearchParams({ page: String(filters.page ?? 0), size: String(filters.size ?? 20), sort: filters.sort ?? 'name', direction: filters.direction ?? 'asc' });
  for (const key of ['search', 'departmentId', 'active', 'startFrom', 'startTo'] as const) { const value = filters[key]; if (value !== undefined && value !== '') params.set(key, String(value)); }
  const value = await request(`?${params}`);
  if (!record(value) || !Array.isArray(value.content)) throw new Error('The API returned an invalid project list.');
  return { content: value.content.map(parseProject), page: Number(value.number ?? value.page ?? 0), size: Number(value.size ?? 20), totalElements: Number(value.totalElements ?? value.content.length), totalPages: Number(value.totalPages ?? 1) };
}
export async function getProject(id: string) { return parseProject(await request(`/${encodeURIComponent(id)}`)); }
export function generateProjectCode() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
}
export async function createProject(input: { name: string; code: string; departmentId: number; startDate: string; endDate: string }) { return parseProject(await request('', { method: 'POST', body: JSON.stringify(input) })); }
export async function updateProject(id: string, input: { name: string; code: string; departmentId: number; startDate: string; endDate: string; active: boolean }) { return parseProject(await request(`/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(input) })); }
