// Inventory API layer. The pages only talk to these functions.
//
// Proposed backend contract (confirm with the backend team):
//   GET   /api/inventory?q=&category=&department=&lowStock=true&page=1&pageSize=8  -> ResourceList
//   GET   /api/inventory/:id                  -> { resource, history }
//   POST  /api/inventory                      body ResourceInput        -> Resource
//   PATCH /api/inventory/:id                  body ResourceInput        -> Resource
//   POST  /api/inventory/:id/allocations      body { quantity, party }  -> Resource
//   POST  /api/inventory/:id/returns          body { quantity, party }  -> Resource
// 401 = not logged in, 403 = not allowed, other errors may include { "message": "..." }.
// The server scopes results by the logged-in user's role and department.
//
// While NEXT_PUBLIC_API_URL is empty, the temporary mock in mock-store.ts is used.
import type { SessionUser } from '../useCurrentUser';
import type {
  ListParams,
  MovementInput,
  Resource,
  ResourceInput,
  ResourceList,
  ResourceWithHistory,
} from './types';
import {
  mockAdd,
  mockAllocate,
  mockEdit,
  mockGet,
  mockList,
  mockReturn,
} from './mock-store';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';
const USE_MOCK = API_URL === '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      ...init,
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  if (res.status === 401) throw new Error('Your session has expired. Please log in again.');
  if (res.status === 403) throw new Error('You do not have permission to do that.');
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? 'Something went wrong on our side. Try again.');
  }
  return res.json() as Promise<T>;
}

const send = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

export function fetchResources(p: ListParams, user: SessionUser): Promise<ResourceList> {
  if (USE_MOCK) return mockList(p, user);
  const qs = new URLSearchParams();
  if (p.q) qs.set('q', p.q);
  if (p.category) qs.set('category', p.category);
  if (p.department) qs.set('department', p.department);
  if (p.lowStock) qs.set('lowStock', 'true');
  qs.set('page', String(p.page));
  qs.set('pageSize', String(p.pageSize));
  return request<ResourceList>(`/api/inventory?${qs.toString()}`);
}

export function fetchResource(id: string, user: SessionUser): Promise<ResourceWithHistory> {
  if (USE_MOCK) return mockGet(id, user);
  return request<ResourceWithHistory>(`/api/inventory/${encodeURIComponent(id)}`);
}

export function addResource(input: ResourceInput, user: SessionUser): Promise<Resource> {
  if (USE_MOCK) return mockAdd(input, user);
  return request<Resource>('/api/inventory', send('POST', input));
}

export function editResource(id: string, input: ResourceInput, user: SessionUser): Promise<Resource> {
  if (USE_MOCK) return mockEdit(id, input, user);
  return request<Resource>(`/api/inventory/${encodeURIComponent(id)}`, send('PATCH', input));
}

export function allocateResource(id: string, input: MovementInput, user: SessionUser): Promise<Resource> {
  if (USE_MOCK) return mockAllocate(id, input, user);
  return request<Resource>(`/api/inventory/${encodeURIComponent(id)}/allocations`, send('POST', input));
}

export function recordReturn(id: string, input: MovementInput, user: SessionUser): Promise<Resource> {
  if (USE_MOCK) return mockReturn(id, input, user);
  return request<Resource>(`/api/inventory/${encodeURIComponent(id)}/returns`, send('POST', input));
}
