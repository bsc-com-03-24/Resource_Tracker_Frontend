// Inventory API layer. The pages only talk to these functions.
//
// Proposed backend contract (confirm with the backend team):
//   GET   /api/v1/resources?search=&category=&page=0&size=8 -> paged resources
// 401 = not logged in, 403 = not allowed, other errors may include { "message": "..." }.
// The server scopes results by the logged-in user's role and department.
//
// The browser calls the same-origin Next.js proxy so HttpOnly auth cookies are
// forwarded to the backend without exposing tokens to client-side JavaScript.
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
  mockEdit,
  mockGet,
  mockList,
  mockReturn,
} from './mock-store';

const USE_MOCK = (process.env.NEXT_PUBLIC_API_URL ?? '') === '';

type ApiResource = {
  id: number;
  code: string;
  name: string;
  category: string;
  quantity: number | null;
  reorderLevel: number;
  availableQuantity: number | null;
  department: { id: number; name: string } | null;
  preferredVendor: { id: number; name: string } | null;
};

type ApiResourcePage = {
  content: ApiResource[];
  page: number;
  size: number;
  totalElements: number;
};

function mapResource(resource: ApiResource): Resource {
  return {
    id: String(resource.id),
    name: resource.name,
    category: resource.category,
    manufacturer: resource.preferredVendor?.name ?? '',
    vendorId: resource.preferredVendor?.id,
    batchNumber: resource.code,
    total: resource.quantity ?? 0,
    available: resource.availableQuantity ?? 0,
    reorderLevel: resource.reorderLevel,
    department: resource.department?.name ?? '',
    updatedAt: new Date().toISOString(),
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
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
  if (p.q) qs.set('search', p.q);
  if (p.category) qs.set('category', p.category);
  qs.set('page', String(p.page - 1));
  qs.set('size', String(p.pageSize));
  return request<ApiResourcePage>(`/api/v1/resources?${qs.toString()}`).then((page) => {
    const items = page.content.map(mapResource);
    const categories = [...new Set(items.map((item) => item.category))].sort();
    const departments = [...new Set(items.map((item) => item.department).filter(Boolean))].sort();
    const lowStock = items.filter((item) => item.available <= item.reorderLevel).length;

    return {
      items,
      total: page.totalElements,
      page: page.page + 1,
      pageSize: page.size,
      lowStockCount: lowStock,
      summary: {
        resources: page.totalElements,
        requested: 0,
        allocated: 0,
        received: 0,
      },
      facets: { categories, departments },
    };
  });
}

export function fetchResource(id: string, user: SessionUser): Promise<ResourceWithHistory> {
  if (USE_MOCK) return mockGet(id, user);
  return request<ApiResource>(`/api/v1/resources/${encodeURIComponent(id)}`).then((resource) => ({
    resource: mapResource(resource),
    history: [],
  }));
}

export function addResource(input: ResourceInput, user: SessionUser): Promise<Resource> {
  if (USE_MOCK) return mockAdd(input, user);
  return request<Resource>('/api/v1/inventory', send('POST', input));
}

export function editResource(id: string, input: ResourceInput, user: SessionUser): Promise<Resource> {
  if (USE_MOCK) return mockEdit(id, input, user);
  return request<Resource>(`/api/v1/inventory/${encodeURIComponent(id)}`, send('PATCH', input));
}

export function recordReturn(id: string, input: MovementInput, user: SessionUser): Promise<Resource> {
  if (USE_MOCK) return mockReturn(id, input, user);
  return request<Resource>(`/api/v1/inventory/${encodeURIComponent(id)}/returns`, send('POST', input));
}
