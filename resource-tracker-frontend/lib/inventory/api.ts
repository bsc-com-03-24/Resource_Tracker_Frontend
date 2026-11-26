import type { SessionUser } from '../useCurrentUser';
import type { CreateResourceInput, ListParams, Resource, ResourceInput, ResourceList, ResourceWithHistory, HistoryEntry } from './types';
import type { Role } from '../auth';
import { getDepartments } from '../../app/api/departmentsApi';

type RecordValue = Record<string, unknown>;
const record = (value: unknown): RecordValue => value && typeof value === 'object' ? value as RecordValue : {};
const number = (v: unknown, fallback = 0) => typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const nameOf = (v: unknown) => typeof v === 'string' ? v : typeof record(v).name === 'string' ? record(v).name as string : '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const endpoint = `/api/v1${path}`;
  let response: Response;
  try {
    response = await fetch(endpoint, { ...init, credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers } });
  } catch (error) { throw new Error(`${endpoint}: network error${error instanceof Error ? ` (${error.message})` : ''}`); }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = body?.message ?? body?.error ?? 'Request failed.';
    throw new Error(`${endpoint} returned ${response.status}: ${String(message)}`);
  }
  return body as T;
}

function mapResource(value: unknown): Resource {
  const r = record(value);
  const quantity = number(r.quantity);
  const available = number(r.availableQuantity, quantity - number(r.reservedQuantity) - number(r.unavailableQuantity));
  return {
    id: String(r.id ?? ''), code: String(r.code ?? ''), name: String(r.name ?? ''), type: String(r.type ?? '').toUpperCase(),
    trackingMethod: r.trackingMethod === 'QUANTITY' || r.trackingMethod === 'INDIVIDUAL' ? r.trackingMethod : undefined,
    category: String(r.category ?? ''), unitOfMeasure: String(r.unitOfMeasure ?? ''), description: String(r.description ?? ''),
    active: r.active !== false, manufacturer: '',
    total: quantity, available, reserved: number(r.reservedQuantity), unavailable: number(r.unavailableQuantity), reorderLevel: number(r.reorderLevel),
    department: nameOf(r.department), departmentId: typeof r.departmentId === 'number' ? r.departmentId : typeof record(r.department).id === 'number' ? record(r.department).id as number : undefined,
    location: String(r.location ?? ''), status: String(r.status ?? ''), updatedAt: String(r.updatedAt ?? r.createdAt ?? ''),
    preferredVendorId: typeof r.preferredVendorId === 'number' ? r.preferredVendorId : typeof record(r.preferredVendor).id === 'number' ? record(r.preferredVendor).id as number : null,
    preferredVendor: nameOf(r.preferredVendor),
  };
}

function unwrapList(value: unknown): { content: unknown[]; page: number; size: number; totalElements: number; totalPages: number } {
  const v = record(value);
  if (!Array.isArray(v.content) || typeof v.page !== 'number' || typeof v.size !== 'number' || typeof v.totalElements !== 'number' || typeof v.totalPages !== 'number') {
    throw new Error('The API returned an invalid paginated resource response.');
  }
  return { content: v.content, page: v.page, size: v.size, totalElements: v.totalElements, totalPages: v.totalPages };
}

export async function fetchResources(p: ListParams, _user?: SessionUser): Promise<ResourceList> {
  void _user;
  const qs = new URLSearchParams({ page: String(Math.max(0, p.page)), size: String(p.size), sort: 'name', direction: 'asc' });
  if (p.q) qs.set('search', p.q);
  if (p.category) qs.set('category', p.category);
  if (p.department) {
    const id = Number(p.department);
    const departmentId = Number.isInteger(id) && id > 0 ? id : (await getDepartments({ search: p.department, page: 0, size: 100 })).content.find(d => d.name === p.department)?.id;
    if (!departmentId) throw new Error(`Department “${p.department}” could not be matched to a backend department.`);
    qs.set('departmentId', String(departmentId));
  }
  if (p.lowStock) qs.set('status', 'LOW_STOCK');
  const endpoint = `/api/v1/resources?${qs}`;
  const raw = await request<unknown>(`/resources?${qs}`);
  let page: ReturnType<typeof unwrapList>;
  try { page = unwrapList(raw); }
  catch (error) { throw new Error(`${endpoint}: ${error instanceof Error ? error.message : String(error)}`); }
  const content = page.content.map(mapResource);
  const facets = record(raw);
  const summary = record(facets.summary);
  const maybeNumber = (v: unknown) => typeof v === 'number' ? v : undefined;
  return { content, page: page.page, size: page.size, totalElements: page.totalElements, totalPages: page.totalPages, lowStockCount: maybeNumber(facets.lowStockCount), summary: { resources: maybeNumber(summary.resources), requested: maybeNumber(summary.requested), allocated: maybeNumber(summary.allocated), received: maybeNumber(summary.received) }, facets: { categories: Array.isArray(record(facets.facets).categories) ? record(facets.facets).categories as string[] : [], departments: Array.isArray(record(facets.facets).departments) ? record(facets.facets).departments as string[] : [] } };
}

export async function fetchResource(id: string, _user?: SessionUser): Promise<ResourceWithHistory> {
  void _user;
  const [resource, movements] = await Promise.all([fetchResourceRecord(id), fetchMovementHistory(id)]);
  const history: HistoryEntry[] = movements.map((item, index) => {
    const h = record(item);
    const rawRole = String(h.recordedBy ?? h.actorRole ?? '').toLowerCase();
    const role = ['admin', 'team_lead', 'department_manager', 'managing_director'].includes(rawRole) ? rawRole as Role : undefined;
    const kind = String(h.type ?? h.movementType ?? '');
    const allowed = ['Requested', 'Allocated', 'Received', 'Issued', 'Returned'];
    return { id: String(h.id ?? index), resourceId: String(h.resourceId ?? id), date: String(h.date ?? h.createdAt ?? ''), type: allowed.find(x => x.toLowerCase() === kind.toLowerCase()) as HistoryEntry['type'] ?? kind as HistoryEntry['type'], quantity: number(h.quantity), party: String(h.party ?? h.description ?? ''), recordedBy: role, department: nameOf(h.department) };
  });
  return { resource, history };
}

export async function fetchResourceRecord(id: string): Promise<Resource> {
  return mapResource(await request<unknown>(`/resources/${encodeURIComponent(id)}`));
}

export async function addResource(input: CreateResourceInput, user?: SessionUser): Promise<Resource> {
  if (user?.role !== 'managing_director') {
    throw new Error('Only managing directors can add resources.');
  }
  const body: RecordValue = {
    name: input.name,
    type: input.type,
    category: input.category,
    unitOfMeasure: input.unitOfMeasure,
    quantity: input.quantity,
    description: input.description,
    location: input.location,
    reorderLevel: input.reorderLevel,
  };
  if (input.type === 'EXTERNAL') {
    body.preferredVendorId = input.preferredVendorId ?? null;
  }
  const raw = await request<unknown>('/resources', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return mapResource(raw);
}

export async function editResource(id: string, input: ResourceInput, _user?: SessionUser): Promise<Resource> {
  if (_user?.role !== 'managing_director') {
    throw new Error('Only managing directors can edit resources.');
  }
  const raw = await request<unknown>(`/resources/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: input.name,
      type: input.type,
      category: input.category,
      unitOfMeasure: input.unitOfMeasure,
      description: input.description,
      quantity: input.quantity,
      location: input.location,
      reorderLevel: input.reorderLevel,
      departmentId: input.departmentId,
      preferredVendorId: input.preferredVendorId,
      active: input.active,
    }),
  });
  return mapResource(raw);
}

export async function correctStock(id: string, newQuantity: number, reason: string, user?: SessionUser): Promise<Resource> {
  if (user?.role !== 'managing_director') {
    throw new Error('Only managing directors can correct resource stock.');
  }
  const result = await request<unknown>(`/resources/${encodeURIComponent(id)}/corrections`, {
    method: 'POST',
    body: JSON.stringify({ newQuantity, reason }),
  });
  const correction = record(result);
  if (typeof correction.movementId !== 'number' || typeof correction.resourceId !== 'number' || typeof correction.quantityChange !== 'number') {
    throw new Error('The API returned an invalid stock correction response.');
  }
  return fetchResourceRecord(id);
}

export async function fetchMovementHistory(id: string): Promise<unknown[]> {
  const raw = await request<unknown>(`/resources/${encodeURIComponent(id)}/movement-history`);
  return Array.isArray(raw) ? raw : Array.isArray(record(raw).content) ? record(raw).content as unknown[] : [];
}
