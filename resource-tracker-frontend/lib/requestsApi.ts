import type { Priority, RequestInput, RequestStatus, ResourceRequest, ReturnInput } from '@/types/request';

type R = Record<string, unknown>;
const obj = (v: unknown): R => v && typeof v === 'object' ? v as R : {};
const text = (v: unknown, fallback = '') => typeof v === 'string' || typeof v === 'number' ? String(v) : fallback;
const firstText = (...values: unknown[]) => values.map((value) => text(value)).find((value) => value.trim()) ?? '';
const num = (v: unknown, fallback = 0) => typeof v === 'number' ? v : fallback;
const statuses: Record<string, RequestStatus> = { PENDING: 'pending', APPROVED: 'approved', PARTIALLY_APPROVED: 'partially_approved', COMPLETED: 'completed', REJECTED: 'rejected', QUERIED: 'queried', WAITLISTED: 'waitlisted', CANCELLED: 'cancelled' };
const statusCode: Record<string, string> = { pending: 'PENDING', approved: 'APPROVED', partially_approved: 'PARTIALLY_APPROVED', completed: 'COMPLETED', rejected: 'REJECTED', queried: 'QUERIED', waitlisted: 'WAITLISTED', cancelled: 'CANCELLED' };

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, { ...init, credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers } });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(response.status === 403 ? 'You do not have permission to access this resource.' : data?.message ?? data?.error ?? `Request failed (${response.status}).`);
  return data as T;
}

function mapRequest(value: unknown): ResourceRequest {
  const request = obj(value);
  if (typeof request.requestId !== 'number' || typeof request.status !== 'string' || !Array.isArray(request.lineItems)) {
    throw new Error('The backend returned an invalid resource request response.');
  }
  const requestPayload = obj(request.payload);
  const payloadLineItems = Array.isArray(requestPayload.lineItems) ? requestPayload.lineItems.map(obj) : [];
  const items = request.lineItems.map((item, index) => ({ ...payloadLineItems[index], ...obj(item) }));
  const status = statuses[request.status.toUpperCase()];
  if (!status) throw new Error(`Unsupported request status: ${request.status}`);
  const priority = typeof request.priority === 'string' ? request.priority.toLowerCase() : '';
  const lineIds = items.flatMap((item) => typeof item.lineItemId === 'number'
    ? [{ lineItemId: item.lineItemId, quantity: num(item.approvedQuantity, num(item.quantity)) }]
    : []);
  const first = items[0] ?? {};
  const firstResource = obj(first.resource);
  const firstInventoryResource = obj(first.inventoryResource);
  const firstResourceDetails = obj(first.resourceDetails);
  const firstResourceId = firstText(
    first.resourceId,
    first.resourceID,
    first.resource_id,
    first.inventoryResourceId,
    first.inventory_resource_id,
    first.itemId,
    first.item_id,
    firstResource.resourceId,
    firstResource.resourceID,
    firstResource.resource_id,
    firstResource.id,
    firstInventoryResource.id,
    firstResourceDetails.id,
    typeof first.resource === 'number' || (typeof first.resource === 'string' && /^\d+$/.test(first.resource)) ? first.resource : '',
  );
  const external = first.type === 'EXTERNAL' || (!firstResourceId && first.resourceId === null);
  const requestNumber = firstText(request.requestNumber, request.requestCode);
  const rawJustification = firstText(request.justification, requestPayload.justification);
  const explicitDescription = firstText(request.description, requestPayload.description);
  const descriptionSeparator = rawJustification.indexOf(': ');
  const justification = descriptionSeparator >= 0 ? rawJustification.slice(0, descriptionSeparator) : rawJustification;
  const description = explicitDescription || (descriptionSeparator >= 0 ? rawJustification.slice(descriptionSeparator + 2) : '');
  const teamObject = obj(request.team);
  const requestingTeamObject = obj(request.requestingTeam);
  const projectObject = obj(request.project);
  const teamId = firstText(
    request.teamId,
    request.teamID,
    request.team_id,
    request.requestingTeamId,
    request.requesting_team_id,
    request.requestingTeamID,
    requestPayload.teamId,
    teamObject.teamId,
    teamObject.team_id,
    teamObject.id,
    requestingTeamObject.teamId,
    requestingTeamObject.team_id,
    requestingTeamObject.id,
    /^\d+$/.test(text(request.team)) ? request.team : '',
  );
  const projectId = firstText(
    request.projectId,
    request.projectID,
    request.project_id,
    requestPayload.projectId,
    projectObject.projectId,
    projectObject.project_id,
    projectObject.id,
    /^\d+$/.test(text(request.project)) ? request.project : '',
  );
  const team = firstText(request.teamName, request.team_name, request.requestingTeamName, request.requesting_team_name, teamObject.name, requestingTeamObject.name, request.team, request.requestingTeam);
  const project = firstText(request.projectName, request.project_name, projectObject.name, request.project);
  const requestedLineItems = items.map((item) => {
    const resource = obj(item.resource);
    const inventoryResource = obj(item.inventoryResource);
    const resourceDetails = obj(item.resourceDetails);
    const resourceId = firstText(
      item.resourceId,
      item.resourceID,
      item.resource_id,
      item.inventoryResourceId,
      item.inventory_resource_id,
      item.itemId,
      item.item_id,
      resource.resourceId,
      resource.resourceID,
      resource.resource_id,
      resource.id,
      inventoryResource.id,
      resourceDetails.id,
      typeof item.resource === 'number' || (typeof item.resource === 'string' && /^\d+$/.test(item.resource)) ? item.resource : '',
    );
    const resourceName = typeof item.resource === 'string' && !/^\d+$/.test(item.resource) ? item.resource : '';
    const name = firstText(
      item.resourceName,
      item.resource_name,
      item.itemName,
      item.item_name,
      resource.resourceName,
      resource.resource_name,
      resource.name,
      inventoryResource.name,
      resourceDetails.resourceName,
      resourceDetails.name,
      item.name,
      item.description,
      resourceName,
    );
    return {
      lineItemId: typeof item.lineItemId === 'number' ? item.lineItemId : null,
      resourceId,
      name: name || (resourceId ? `Resource ${resourceId}` : 'Resource'),
      quantity: num(item.quantity),
      requestedDurationDays: typeof item.requestedDurationDays === 'number' ? item.requestedDurationDays : undefined,
    };
  });
  const createdAt = firstText(
    request.createdAt,
    request.created_at,
    request.submittedAt,
    request.submitted_at,
    request.submittedDate,
    request.requestDate,
    request.requestedAt,
    request.createdDate,
    request.createdOn,
    request.date,
  );
  const requesterObject = obj(request.requester);
  const requiredDate = firstText(request.requiredDate, requestPayload.requiredDate);
  return {
    id: String(request.requestId),
    requestNumber,
    itemDescription: requestedLineItems[0]?.name ?? requestNumber,
    description,
    justification: justification as ResourceRequest['justification'],
    quantity: items.reduce((sum, item) => sum + num(item.quantity), 0),
    resourceId: firstResourceId,
    resourceSource: external ? 'external' : 'internal',
    manufacturer: text(first.manufacturer),
    vendorId: text(first.vendorId),
    vendor: '',
    projectId, project, teamId, team,
    department: text(request.departmentName, text(obj(request.department).name, text(request.department))),
    fulfilmentPreference: external ? 'External request' : 'Internal request',
    requiredDate,
    date: createdAt ? createdAt.slice(0, 10) : '',
    status,
    requester: text(request.requesterName, text(requestedRequesterName(requesterObject), text(request.requester))),
    assignedApprover: '',
    comments: [], history: [], createdAt,
    priority: ['low', 'medium', 'high', 'critical'].includes(priority) ? priority as Priority : undefined,
    approvalQuantities: lineIds.length ? lineIds : undefined,
    requestedLineItems,
    approvedLineItems: requestedLineItems.map(({ lineItemId, name, quantity }, index) => ({
      lineItemId,
      name,
      quantity: num(items[index]?.approvedQuantity, quantity),
    })),
  };
}

function requestedRequesterName(value: R): string {
  return text(value.name, text(value.fullName, text(value.email)));
}

function mapHistory(value: unknown): ResourceRequest['history'] {
  if (!Array.isArray(value)) throw new Error('The backend returned an invalid request history response.');
  return value.map((entry, index) => {
    const item = obj(entry);
    if (typeof item.eventType !== 'string') throw new Error('The backend returned an invalid request history entry.');
    return {
      id: text(item.id, String(index)),
      action: [item.fromStatus, item.toStatus].filter((part): part is string => typeof part === 'string').join(' → ') || item.eventType,
      by: item.actorId == null ? text(item.actorType) : String(item.actorId),
      note: typeof item.comment === 'string' ? item.comment : undefined,
      at: typeof item.createdAt === 'string' ? item.createdAt : '',
    };
  });
}

function mapComments(value: unknown): ResourceRequest['comments'] {
  if (!Array.isArray(value)) throw new Error('The backend returned an invalid request history response.');
  return value.flatMap((entry, index) => {
    const item = obj(entry);
    if (typeof item.comment !== 'string' || !item.comment) return [];
    return [{
      id: text(item.id, String(index)),
      author: item.actorId == null ? text(item.actorType) : String(item.actorId),
      type: /query/i.test(text(item.eventType)) ? 'query' as const : 'response' as const,
      message: item.comment,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    }];
  });
}

export type RequestListFilters = { search?: string; page?: number; size?: number; sort?: string; direction?: 'asc' | 'desc'; status?: string; teamId?: string; projectId?: string; assignedManagerId?: string; needsReassignment?: boolean; from?: string; to?: string };
export async function getRequests(filters: RequestListFilters = {}): Promise<ResourceRequest[]> {
  const size = Math.min(100, Math.max(1, Math.floor(filters.size ?? 100)));
  let page = Math.max(0, Math.floor(filters.page ?? 0));
  const query = new URLSearchParams({ size: String(size), sort: filters.sort ?? 'createdAt', direction: filters.direction ?? 'desc' });
  for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== '' && value !== 'all') {
    if (key === 'page' || key === 'size') continue;
    const normalized = String(value);
    query.set(key, key === 'status' ? statusCode[normalized] ?? normalized.toUpperCase() : normalized);
  }

  const requests: ResourceRequest[] = [];
  while (true) {
    query.set('page', String(page));
    const raw = await api<unknown>(`/requests?${query}`);
    const response = obj(raw);
    const values = Array.isArray(response.content) ? response.content : null;
    if (
      !values || typeof response.page !== 'number' || typeof response.size !== 'number' ||
      typeof response.totalElements !== 'number' || typeof response.totalPages !== 'number' ||
      response.page !== page || response.size < 1 || response.totalPages < 0
    ) throw new Error('The backend returned an invalid paginated requests response.');

    requests.push(...values.map(mapRequest));
    if (response.totalPages === 0 || page + 1 >= response.totalPages) break;
    page = response.page + 1;
  }

  return requests;
}

export async function getRequest(id: string): Promise<ResourceRequest | null> {
  try {
    const raw = await api<unknown>(`/requests/${encodeURIComponent(id)}`);
    const request = mapRequest(raw);
    const requestedLineItems = await Promise.all((request.requestedLineItems ?? []).map(async (item) => {
      if (!item.resourceId || !/^Resource(?: \d+)?$/.test(item.name)) return item;
      try {
        const response = obj(await api<unknown>(`/resources/${encodeURIComponent(item.resourceId)}`));
        const resource = obj(response.resource);
        const name = firstText(response.name, resource.name);
        return name ? { ...item, name } : item;
      } catch {
        return item;
      }
    }));
    request.requestedLineItems = requestedLineItems;
    request.itemDescription = requestedLineItems[0]?.name || request.itemDescription;
    request.resourceId = requestedLineItems[0]?.resourceId || request.resourceId;
    request.approvedLineItems = requestedLineItems.map((item, index) => ({
      lineItemId: item.lineItemId,
      name: item.name,
      quantity: request.approvedLineItems?.[index]?.quantity ?? item.quantity,
    }));

    const historyResponse = await api<unknown>(`/requests/${encodeURIComponent(id)}/history`);
    request.history = mapHistory(historyResponse);
    request.comments = mapComments(historyResponse);
    const oldestHistoryAt = request.history
      .map((entry) => entry.at)
      .filter((date) => date && !Number.isNaN(new Date(date).getTime()))
      .sort((left, right) => new Date(left).getTime() - new Date(right).getTime())[0];
    if ((!request.date || Number.isNaN(new Date(request.date).getTime())) && oldestHistoryAt) {
      request.date = new Date(oldestHistoryAt).toISOString().slice(0, 10);
    }
    if (!request.createdAt && oldestHistoryAt) request.createdAt = oldestHistoryAt;
    return request;
  }
  catch (e) { if (e instanceof Error && /\(404\)/.test(e.message)) return null; throw e; }
}
export async function createRequest(input: RequestInput | { payload: NonNullable<RequestInput['payload']> }): Promise<ResourceRequest> {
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
export async function setPriority(id: string, priority: Priority): Promise<ResourceRequest> {
  return mapRequest(await api(`/requests/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ priority: priority.toUpperCase() }) }));
}
export async function approveRequest(id: string, request: ResourceRequest, note?: string) {
  if (!request.approvalQuantities?.length) throw new Error('The response did not include line item IDs required for manager approval.');
  return updateStatus(id, 'APPROVED', {
    approvedQuantities: request.approvalQuantities.map((item) => ({ lineItemId: item.lineItemId, quantity: item.quantity })),
    ...(note ? { commentApproval: note } : {}),
  });
}
export async function rejectRequest(id: string, reason: string) { return updateStatus(id, 'REJECTED', { commentApproval: reason }); }
export async function queryRequest(id: string, message: string) { return updateStatus(id, 'QUERIED', { commentApproval: message }); }
export type RequestBudgetReview = { departmentId: number; budget: number; committed: number; remaining: number; requestCost: number; exceedsBudget: boolean };
export type StockReturnReview = { returnId: number; quantity: number; condition: 'USABLE' | 'DAMAGED' | 'LOST' | 'QUARANTINED' | null; status: 'PENDING' | 'VERIFIED' | 'REJECTED'; returnedBy: number; returnedAt: string | null; verifiedBy: number | null; verifiedAt: string | null; note: string | null };
export type ReturnExtension = { id: number; issueId: number; requestedReturnDate: string; reason: string; status: 'PENDING' | 'APPROVED' | 'REJECTED'; decisionComment: string | null; requestedBy: number; decidedBy: number | null; createdAt: string | null; decidedAt: string | null };
export type StockIssue = { issueId: number; requestId: number; requestNumber: string; lineItemId: number; resourceId: number; teamId: number; teamName: string; quantity: number; returnedQuantity: number; outstandingQuantity: number; expectedReturnDate: string | null; returns: StockReturnReview[]; extensions: ReturnExtension[] };
export type StockIssueRequest = { lineItemId: number; quantity: number };
export type IssueWorkflowRequest =
  | { action: 'SUBMIT_RETURN'; issueId: number; quantity: number; note?: string }
  | { action: 'VERIFY_RETURN'; issueId: number; returnId: number; condition: 'USABLE' | 'DAMAGED' | 'LOST' | 'QUARANTINED'; quantity?: number; note?: string }
  | { action: 'REQUEST_EXTENSION'; issueId: number; newExpectedReturnDate: string; reason: string }
  | { action: 'DECIDE_EXTENSION'; issueId: number; extensionId: number; decision: 'APPROVE' | 'REJECT'; comment?: string };

export async function getRequestHistory(id: string): Promise<ResourceRequest['history']> {
  return mapHistory(await api(`/requests/${encodeURIComponent(id)}/history`));
}
export async function getRequestBudget(id: string): Promise<RequestBudgetReview> {
  const value = obj(await api<unknown>(`/requests/${encodeURIComponent(id)}/budget`));
  const numeric = ['departmentId', 'budget', 'committed', 'remaining', 'requestCost'] as const;
  if (numeric.some((key) => typeof value[key] !== 'number') || typeof value.exceedsBudget !== 'boolean') {
    throw new Error('The backend returned an invalid budget review response.');
  }
  return value as RequestBudgetReview;
}
export async function getRequestIssues(id: string): Promise<StockIssue[]> {
  const value = await api<unknown>(`/requests/${encodeURIComponent(id)}/issues`);
  if (!Array.isArray(value)) throw new Error('The backend returned an invalid issues response.');
  return value.map((entry) => {
    const issue = obj(entry);
    const required = ['issueId', 'requestId', 'lineItemId', 'resourceId', 'teamId', 'quantity', 'returnedQuantity', 'outstandingQuantity'];
    if (required.some((key) => typeof issue[key] !== 'number') || !Array.isArray(issue.returns) || !Array.isArray(issue.extensions)) {
      throw new Error('The backend returned an invalid stock issue record.');
    }
    return {
      issueId: issue.issueId as number, requestId: issue.requestId as number, requestNumber: text(issue.requestNumber),
      lineItemId: issue.lineItemId as number, resourceId: issue.resourceId as number, teamId: issue.teamId as number,
      teamName: text(issue.teamName), quantity: issue.quantity as number, returnedQuantity: issue.returnedQuantity as number,
      outstandingQuantity: issue.outstandingQuantity as number,
      expectedReturnDate: typeof issue.expectedReturnDate === 'string' ? issue.expectedReturnDate : null,
      returns: issue.returns.map((entry) => {
        const item = obj(entry);
        if (typeof item.returnId !== 'number' || typeof item.quantity !== 'number' || typeof item.status !== 'string' || typeof item.returnedBy !== 'number') throw new Error('The backend returned an invalid return review.');
        return { returnId: item.returnId, quantity: item.quantity, condition: typeof item.condition === 'string' ? item.condition as StockReturnReview['condition'] : null, status: item.status as StockReturnReview['status'], returnedBy: item.returnedBy, returnedAt: typeof item.returnedAt === 'string' ? item.returnedAt : null, verifiedBy: typeof item.verifiedBy === 'number' ? item.verifiedBy : null, verifiedAt: typeof item.verifiedAt === 'string' ? item.verifiedAt : null, note: typeof item.note === 'string' ? item.note : null };
      }),
      extensions: issue.extensions.map((entry) => {
        const item = obj(entry);
        if (typeof item.id !== 'number' || typeof item.issueId !== 'number' || typeof item.requestedReturnDate !== 'string' || typeof item.reason !== 'string' || typeof item.status !== 'string' || typeof item.requestedBy !== 'number') throw new Error('The backend returned an invalid return extension.');
        return { id: item.id, issueId: item.issueId, requestedReturnDate: item.requestedReturnDate, reason: item.reason, status: item.status as ReturnExtension['status'], decisionComment: typeof item.decisionComment === 'string' ? item.decisionComment : null, requestedBy: item.requestedBy, decidedBy: typeof item.decidedBy === 'number' ? item.decidedBy : null, createdAt: typeof item.createdAt === 'string' ? item.createdAt : null, decidedAt: typeof item.decidedAt === 'string' ? item.decidedAt : null };
      }),
    };
  });
}
export async function createStockIssue(id: string, input: StockIssueRequest): Promise<{ id: number; requestId: number; lineItemId: number; resourceId: number; quantity: number; returnedQuantity: number; receiver: { id: number; name: string } | null; expectedReturnDate: string | null }> {
  const value = obj(await api<unknown>(`/requests/${encodeURIComponent(id)}/issues`, { method: 'POST', body: JSON.stringify(input) }));
  const fields = ['id', 'requestId', 'lineItemId', 'resourceId', 'quantity', 'returnedQuantity'];
  const receiver = value.receiver;
  if (fields.some((field) => typeof value[field] !== 'number') || (receiver != null && (typeof receiver !== 'object' || Array.isArray(receiver))) || !(typeof value.expectedReturnDate === 'string' || value.expectedReturnDate === null || value.expectedReturnDate === undefined)) {
    throw new Error('The backend returned an invalid stock issue creation response.');
  }
  const receiverValue = obj(receiver);
  if (receiver != null && (typeof receiverValue.id !== 'number' || typeof receiverValue.name !== 'string')) throw new Error('The backend returned an invalid issue receiver.');
  return { id: value.id as number, requestId: value.requestId as number, lineItemId: value.lineItemId as number, resourceId: value.resourceId as number, quantity: value.quantity as number, returnedQuantity: value.returnedQuantity as number, receiver: receiver == null ? null : { id: receiverValue.id as number, name: receiverValue.name as string }, expectedReturnDate: typeof value.expectedReturnDate === 'string' ? value.expectedReturnDate : null };
}
export async function returnResource(id: string, input: ReturnInput): Promise<ResourceRequest> {
  const issue = (await getRequestIssues(id)).find((item) => item.outstandingQuantity > 0);
  if (!issue) throw new Error('There is no issued quantity available to return.');
  if (input.quantityReturned > issue.outstandingQuantity) throw new Error('Return quantity exceeds the outstanding issued quantity.');
  await updateIssueWorkflow(id, { action: 'SUBMIT_RETURN', issueId: issue.issueId, quantity: input.quantityReturned, ...(input.remarks ? { note: input.remarks } : {}) });
  const updated = await getRequest(id);
  if (!updated) throw new Error('The return was submitted, but the request could not be reloaded.');
  return updated;
}
export async function verifyStockReturn(id: string, input: Extract<IssueWorkflowRequest, { action: 'VERIFY_RETURN' }>): Promise<unknown> {
  return updateIssueWorkflow(id, input);
}
export async function requestReturnExtension(id: string, input: Extract<IssueWorkflowRequest, { action: 'REQUEST_EXTENSION' }>): Promise<unknown> {
  return updateIssueWorkflow(id, input);
}
export async function decideReturnExtension(id: string, input: Extract<IssueWorkflowRequest, { action: 'DECIDE_EXTENSION' }>): Promise<unknown> {
  return updateIssueWorkflow(id, input);
}
export async function updateIssueWorkflow(id: string, input: IssueWorkflowRequest): Promise<unknown> {
  const result = await api<unknown>(`/requests/${encodeURIComponent(id)}/issue`, { method: 'PUT', body: JSON.stringify(input) });
  if (result !== null && (typeof result !== 'object' || Array.isArray(result))) throw new Error('The backend returned an invalid issue workflow response.');
  return result;
}
