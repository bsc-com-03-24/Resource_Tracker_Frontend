import type { Priority, RequestInput, RequestStatus, ResourceRequest, ReturnInput } from '@/types/request';

type R = Record<string, unknown>;
const obj = (v: unknown): R => v && typeof v === 'object' ? v as R : {};
const text = (v: unknown, fallback = '') => typeof v === 'string' || typeof v === 'number' ? String(v) : fallback;
const num = (v: unknown, fallback = 0) => typeof v === 'number' ? v : fallback;
const statuses: Record<string, RequestStatus> = { PENDING: 'pending', UNDER_REVIEW: 'under_review', APPROVED: 'approved', REJECTED: 'rejected', QUERIED: 'queried', WAITLISTED: 'waitlisted', CANCELLED: 'cancelled', FULFILLED: 'fulfilled' };
const statusCode: Record<string, string> = { pending: 'PENDING', under_review: 'UNDER_REVIEW', approved: 'APPROVED', rejected: 'REJECTED', queried: 'QUERIED', waitlisted: 'WAITLISTED', cancelled: 'CANCELLED', fulfilled: 'FULFILLED' };

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, { ...init, credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers } });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message ?? data?.error ?? `Request failed (${response.status}).`);
  return data as T;
}

function mapRequest(v: unknown): ResourceRequest {
  const r = obj(v); const items = Array.isArray(r.lineItems) ? r.lineItems.map(obj) : [];
  const first = items[0] ?? {};
  const resource = obj(first.resource);
  const comments = Array.isArray(r.comments) ? r.comments.map((c, i) => { const x = obj(c); return { id: text(x.id, String(i)), author: text(x.author ?? x.createdBy), type: /query/i.test(text(x.type)) ? 'query' as const : 'response' as const, message: text(x.message ?? x.comment), createdAt: text(x.createdAt) }; }) : [];
  const history = Array.isArray(r.history) ? r.history.map((h, i) => { const x = obj(h); return { id: text(x.id, String(i)), action: text(x.action ?? x.status), by: text(x.by ?? x.actor), note: text(x.note ?? x.comment) || undefined, at: text(x.at ?? x.createdAt) }; }) : [];
  return {
    id: text(r.requestId ?? r.id), itemDescription: items.map(x => text(obj(x.resource).name ?? x.description ?? x.resourceName, 'Resource')).join(', ') || 'Request',
    description: text(r.description), justification: text(r.justification, 'Other') as ResourceRequest['justification'], quantity: items.reduce((s, x) => s + num(x.quantity), 0),
    resourceId: text(first.resourceId ?? resource.id), resourceSource: text(resource.type).toUpperCase() === 'EXTERNAL' ? 'external' : 'internal',
    manufacturer: text(first.manufacturer ?? resource.manufacturer), vendorId: text(r.vendorId), vendor: text(obj(r.vendor).name, text(r.vendorId)),
    projectId: text(obj(r.project).id ?? r.projectId), project: text(obj(r.project).name, text(r.projectId)), teamId: text(obj(r.team).id ?? r.teamId), team: text(obj(r.team).name, text(r.teamId)),
    department: text(obj(r.department).name, text(r.departmentId)), fulfilmentPreference: 'Deliver to team', requiredDate: text(r.requiredDate).slice(0, 10), date: text(r.createdAt).slice(0, 10),
    status: statuses[text(r.status).toUpperCase()] ?? (() => { throw new Error(`Unsupported request status: ${text(r.status)}`); })(), requester: text(obj(r.requester).name, text(r.requesterId)), assignedApprover: text(obj(r.assignedManager).name, text(r.assignedManagerId)),
    comments, history, createdAt: text(r.createdAt), priority: text(r.priority).toLowerCase() as Priority || undefined,
    rejectionReason: text(r.commentApproval) || undefined,
    payload: { teamId: num(obj(r.team).id ?? r.teamId), projectId: num(obj(r.project).id ?? r.projectId), vendorId: r.vendorId == null ? null : num(r.vendorId), justification: text(r.justification), requiredDate: text(r.requiredDate).slice(0, 10), lineItems: items.flatMap(x => x.resourceId == null ? [] : [{ resourceId: num(x.resourceId), quantity: num(x.quantity), requestedDurationDays: num(x.requestedDurationDays) || undefined }]) },
  };
}

export type RequestListFilters = { search?: string; page?: number; size?: number; sort?: string; direction?: 'asc' | 'desc'; status?: string; teamId?: string; projectId?: string; assignedManagerId?: string; needsReassignment?: boolean; from?: string; to?: string };
export async function getRequests(filters: RequestListFilters = {}): Promise<ResourceRequest[]> {
  const size = Math.min(100, Math.max(1, Math.floor(filters.size ?? 100)));
  let page = Math.max(0, Math.floor(filters.page ?? 0));
  const query = new URLSearchParams({
    size: String(size),
    sort: filters.sort ?? 'createdAt',
    direction: filters.direction ?? 'desc',
  });

  for (const [key, value] of Object.entries(filters)) {
    if (key === 'page' || key === 'size' || value === undefined || value === '' || value === 'all') continue;
    const normalized = String(value);
    query.set(key, key === 'status' ? statusCode[normalized] ?? normalized.toUpperCase() : normalized);
  }

  const requests: ResourceRequest[] = [];
  while (true) {
    query.set('page', String(page));
    const raw = await api<unknown>(`/requests?${query}`);
    const response = obj(raw);
    const values = Array.isArray(raw)
      ? raw
      : Array.isArray(response.content)
        ? response.content
        : Array.isArray(response.items)
          ? response.items
          : Array.isArray(response.data)
            ? response.data
          : null;
    if (!values) throw new Error('The backend returned an unexpected requests response.');

    requests.push(...values.map(mapRequest));
    if (Array.isArray(raw) || values.length === 0) break;

    const responseSize = typeof response.size === 'number' && response.size > 0
      ? response.size
      : size;
    const totalPages = typeof response.totalPages === 'number'
      ? response.totalPages
      : typeof response.total_pages === 'number'
        ? response.total_pages
        : typeof response.totalElements === 'number'
          ? Math.ceil(response.totalElements / responseSize)
          : typeof response.total_elements === 'number'
            ? Math.ceil(response.total_elements / responseSize)
            : undefined;
    const hasNext = typeof response.hasNext === 'boolean'
      ? response.hasNext
      : typeof response.has_next === 'boolean'
        ? response.has_next
        : typeof response.last === 'boolean'
          ? !response.last
          : undefined;

    if (totalPages !== undefined && page + 1 >= totalPages) break;
    if (hasNext === false) break;
    if (totalPages === undefined && hasNext === undefined && values.length < size) break;
    page += 1;
  }

  return requests;
}

export async function getRequest(id: string): Promise<ResourceRequest | null> {
  try {
    const raw = await api<unknown>(`/requests/${encodeURIComponent(id)}`);
    const [history] = await Promise.all([getRequestHistory(id)]);
    return mapRequest({ ...obj(raw), history: Array.isArray(history) ? history : obj(history).content });
  }
  catch (e) { if (e instanceof Error && /\(404\)/.test(e.message)) return null; throw e; }
}
export async function createRequest(input: RequestInput): Promise<ResourceRequest> {
  const p = input.payload;
  if (!p) throw new Error('Request payload is missing.');
  return mapRequest(await api('/requests', { method: 'POST', body: JSON.stringify(p) }));
}
export async function updateRequest(id: string, input: RequestInput): Promise<ResourceRequest> {
  const p = input.payload;
  if (!p) throw new Error('Request payload is missing.');
  return mapRequest(await api(`/requests/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ status: 'PENDING', comment: input.description, lineItems: p.lineItems }) }));
}
async function updateStatus(id: string, status: string, extra: R = {}) { return mapRequest(await api(`/requests/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ status, ...extra }) })); }
export async function cancelRequest(id: string) { return updateStatus(id, 'CANCELLED'); }
export async function respondToQuery(id: string, message: string) { return updateStatus(id, 'PENDING', { comment: message }); }
export async function startReview(_id: string): Promise<ResourceRequest> { void _id; throw new Error('The documented request update contract does not allow a review-start status.'); }
export async function setPriority(_id: string, _priority: Priority): Promise<ResourceRequest> { void _id; void _priority; throw new Error('Priority is not part of the documented request update contract.'); }
export async function approveRequest(id: string, note?: string) { return updateStatus(id, 'APPROVED', { commentApproval: note }); }
export async function rejectRequest(id: string, reason: string) { return updateStatus(id, 'REJECTED', { commentApproval: reason }); }
export async function queryRequest(id: string, message: string) { return updateStatus(id, 'QUERIED', { commentApproval: message }); }
export async function returnResource(_id: string, _input: ReturnInput): Promise<ResourceRequest> { void _id; void _input; throw new Error('Request return submission is not included in the documented request API.'); }
export async function confirmReturn(_id: string): Promise<ResourceRequest> { void _id; throw new Error('Return confirmation is not included in the documented request API.'); }
export async function getRequestHistory(id: string) { return api(`/requests/${encodeURIComponent(id)}/history`); }
