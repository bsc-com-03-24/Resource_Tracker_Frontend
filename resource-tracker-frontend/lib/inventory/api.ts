import type { SessionUser } from '../useCurrentUser';
import type {
  AssetMovement,
  AssetRegistrationInput,
  AssetStatus,
  AssetStatusCorrection,
  CreateResourceInput,
  HistoryEntry,
  ListParams,
  Resource,
  ResourceAsset,
  ResourceInput,
  ResourceList,
  ResourceWithHistory,
  TrackingMethod,
} from './types';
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
  const rawCounts = r.assetCounts;
  const counts = rawCounts && typeof rawCounts === 'object' && !Array.isArray(rawCounts)
    ? record(rawCounts)
    : null;
  const assetCounts = counts
    ? {
        totalRegistered: number(counts.totalRegistered),
        available: number(counts.available),
        reserved: number(counts.reserved),
        issued: number(counts.issued),
        damaged: number(counts.damaged),
        missing: number(counts.missing),
        disposed: number(counts.disposed),
        returnPending: number(counts.returnPending),
      }
    : null;
  const quantity = number(r.quantity, assetCounts?.totalRegistered ?? 0);
  const available = number(
    r.availableQuantity,
    assetCounts?.available ??
      quantity - number(r.reservedQuantity) - number(r.unavailableQuantity),
  );
  const trackingMethod: TrackingMethod =
    r.trackingMethod === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'QUANTITY';
  return {
    id: String(r.id ?? ''), code: String(r.code ?? ''), name: String(r.name ?? ''), type: String(r.type ?? '').toUpperCase(),
    trackingMethod: r.trackingMethod === 'QUANTITY' || r.trackingMethod === 'INDIVIDUAL' ? r.trackingMethod : undefined,
    category: String(r.category ?? ''), unitOfMeasure: String(r.unitOfMeasure ?? ''), description: String(r.description ?? ''),
    active: r.active !== false, manufacturer: '',
    total: quantity, available, reserved: number(r.reservedQuantity, assetCounts?.reserved ?? 0), unavailable: number(r.unavailableQuantity, assetCounts ? assetCounts.damaged + assetCounts.missing + assetCounts.disposed : 0), reorderLevel: number(r.reorderLevel),
    department: nameOf(r.department), departmentId: typeof r.departmentId === 'number' ? r.departmentId : typeof record(r.department).id === 'number' ? record(r.department).id as number : undefined,
    location: String(r.location ?? ''), status: String(r.status ?? ''), updatedAt: String(r.updatedAt ?? r.createdAt ?? ''),
    preferredVendorId: typeof r.preferredVendorId === 'number' ? r.preferredVendorId : typeof record(r.preferredVendor).id === 'number' ? record(r.preferredVendor).id as number : null,
    preferredVendor: nameOf(r.preferredVendor),
    trackingMethod,
    assetCounts,
  };
}

const ASSET_STATUSES: readonly AssetStatus[] = [
  'AVAILABLE',
  'RESERVED',
  'ISSUED',
  'RETURN_PENDING',
  'DAMAGED',
  'MISSING',
  'DISPOSED',
];

function mapAsset(value: unknown): ResourceAsset {
  const asset = record(value);
  if (
    typeof asset.id !== 'number' ||
    typeof asset.resourceId !== 'number' ||
    typeof asset.assetCode !== 'string' ||
    typeof asset.status !== 'string' ||
    !ASSET_STATUSES.includes(asset.status as AssetStatus)
  ) {
    throw new Error('The API returned an invalid resource asset.');
  }
  return {
    id: asset.id,
    resourceId: asset.resourceId,
    assetCode: asset.assetCode,
    serialNumber: typeof asset.serialNumber === 'string' ? asset.serialNumber : null,
    status: asset.status as AssetStatus,
    location: typeof asset.location === 'string' ? asset.location : null,
    assignedUserId: typeof asset.assignedUserId === 'number' ? asset.assignedUserId : null,
    createdAt: typeof asset.createdAt === 'string' ? asset.createdAt : null,
  };
}

function mapAssetMovement(value: unknown): AssetMovement {
  const movement = record(value);
  if (
    typeof movement.id !== 'number' ||
    typeof movement.type !== 'string' ||
    typeof movement.newStatus !== 'string' ||
    !ASSET_STATUSES.includes(movement.newStatus as AssetStatus) ||
    typeof movement.actorId !== 'number' ||
    typeof movement.reason !== 'string'
  ) {
    throw new Error('The API returned an invalid asset movement.');
  }
  const previousStatus =
    typeof movement.previousStatus === 'string' &&
    ASSET_STATUSES.includes(movement.previousStatus as AssetStatus)
      ? (movement.previousStatus as AssetStatus)
      : null;
  const nullableNumber = (key: string) =>
    typeof movement[key] === 'number' ? movement[key] as number : null;
  const nullableString = (key: string) =>
    typeof movement[key] === 'string' ? movement[key] as string : null;
  return {
    id: movement.id,
    type: movement.type,
    previousStatus,
    newStatus: movement.newStatus as AssetStatus,
    previousLocation: nullableString('previousLocation'),
    newLocation: nullableString('newLocation'),
    reason: movement.reason,
    actorId: movement.actorId,
    createdAt: nullableString('createdAt'),
    relatedIssueId: nullableNumber('relatedIssueId'),
    relatedReturnId: nullableNumber('relatedReturnId'),
    previousAssignedUserId: nullableNumber('previousAssignedUserId'),
    newAssignedUserId: nullableNumber('newAssignedUserId'),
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
  const resource = await fetchResourceRecord(id);
  const [movements, assets] = await Promise.all([
    fetchMovementHistory(id),
    resource.trackingMethod === 'INDIVIDUAL' ? fetchResourceAssets(id) : Promise.resolve([]),
  ]);
  const history: HistoryEntry[] = movements.map((item, index) => {
    const h = record(item);
    const rawRole = String(h.recordedBy ?? h.actorRole ?? '').toLowerCase();
    const role = ['admin', 'team_lead', 'department_manager', 'managing_director'].includes(rawRole) ? rawRole as Role : undefined;
    const kind = String(h.movementType ?? h.type ?? '');
    return {
      id: String(h.movementId ?? h.id ?? index),
      resourceId: String(h.resourceId ?? id),
      date: String(h.movementDate ?? h.date ?? h.createdAt ?? ''),
      type: kind as HistoryEntry['type'],
      quantity: number(h.quantity),
      party: String(h.teamName ?? h.party ?? h.description ?? ''),
      recordedBy: role,
      department: nameOf(h.department),
      assetId: typeof h.assetId === 'number' ? h.assetId : null,
      assetCode: typeof h.assetCode === 'string' ? h.assetCode : null,
      reason: typeof h.reason === 'string' ? h.reason : null,
      previousAssetStatus: typeof h.previousAssetStatus === 'string' ? h.previousAssetStatus : null,
      newAssetStatus: typeof h.newAssetStatus === 'string' ? h.newAssetStatus : null,
      previousLocation: typeof h.previousLocation === 'string' ? h.previousLocation : null,
      newLocation: typeof h.newLocation === 'string' ? h.newLocation : null,
      previousAssignedUserId: typeof h.previousAssignedUserId === 'number' ? h.previousAssignedUserId : null,
      newAssignedUserId: typeof h.newAssignedUserId === 'number' ? h.newAssignedUserId : null,
    };
  });
  return { resource, history, assets };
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
    trackingMethod: input.trackingMethod,
    category: input.category,
    unitOfMeasure: input.unitOfMeasure,
    description: input.description,
    location: input.location,
    reorderLevel: input.reorderLevel,
  };
  if (input.trackingMethod === 'QUANTITY') {
    body.quantity = input.quantity;
  }
  if (input.type === 'EXTERNAL') {
    body.preferredVendorId = input.preferredVendorId ?? null;
  }
  const raw = await request<unknown>('/resources', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return mapResource(raw);
}

export async function registerResourceAssets(
  id: string,
  assets: AssetRegistrationInput[],
  user?: SessionUser,
): Promise<ResourceAsset[]> {
  if (user?.role !== 'managing_director') {
    throw new Error('Only managing directors can register resource assets.');
  }
  const raw = await request<unknown>(
    `/resources/${encodeURIComponent(id)}/assets`,
    {
      method: 'POST',
      body: JSON.stringify(
        assets.map((asset) => ({
          assetCode: asset.assetCode.trim(),
          ...(asset.serialNumber?.trim()
            ? { serialNumber: asset.serialNumber.trim() }
            : {}),
          ...(asset.location?.trim() ? { location: asset.location.trim() } : {}),
        })),
      ),
    },
  );
  if (!Array.isArray(raw)) {
    throw new Error('The API returned an invalid asset registration response.');
  }
  return raw.map(mapAsset);
}

export async function fetchResourceAssets(id: string): Promise<ResourceAsset[]> {
  const raw = await request<unknown>(
    `/resources/${encodeURIComponent(id)}/assets`,
  );
  if (!Array.isArray(raw)) {
    throw new Error('The API returned an invalid resource assets response.');
  }
  return raw.map(mapAsset);
}

export async function fetchAssetHistory(id: number): Promise<AssetMovement[]> {
  const raw = await request<unknown>(
    `/resources/assets/${encodeURIComponent(String(id))}/history`,
  );
  if (!Array.isArray(raw)) {
    throw new Error('The API returned an invalid asset history response.');
  }
  return raw.map(mapAssetMovement);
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
      location: input.location,
      reorderLevel: input.reorderLevel,
      preferredVendorId: input.preferredVendorId,
      active: input.active,
    }),
  });
  return mapResource(raw);
}

export type InventoryCorrectionInput =
  | { trackingMethod: 'QUANTITY'; newQuantity: number; reason: string }
  | { trackingMethod: 'INDIVIDUAL'; assets: AssetStatusCorrection[]; reason: string };

export async function correctInventory(
  id: string,
  input: InventoryCorrectionInput,
  user?: SessionUser,
): Promise<Resource> {
  if (user?.role !== 'managing_director') {
    throw new Error('Only managing directors can correct resource stock.');
  }
  if (!input.reason.trim()) {
    throw new Error('Enter a reason for correcting inventory.');
  }
  if (input.trackingMethod === 'INDIVIDUAL' && input.assets.length === 0) {
    throw new Error('Select at least one asset to correct.');
  }
  const result = record(
    await request<unknown>(`/resources/${encodeURIComponent(id)}/corrections`, {
    method: 'PUT',
    body: JSON.stringify(
      input.trackingMethod === 'QUANTITY'
        ? { newQuantity: input.newQuantity, reason: input.reason.trim() }
        : { assets: input.assets, reason: input.reason.trim() },
    ),
    }),
  );
  if (
    typeof result.resourceId !== 'number' ||
    result.resourceId !== Number(id) ||
    result.trackingMethod !== input.trackingMethod
  ) {
    throw new Error('The API returned an invalid inventory correction response.');
  }
  return fetchResourceRecord(id);
}

export async function fetchMovementHistory(id: string): Promise<unknown[]> {
  const raw = await request<unknown>(`/resources/${encodeURIComponent(id)}/movement-history`);
  return Array.isArray(raw) ? raw : Array.isArray(record(raw).content) ? record(raw).content as unknown[] : [];
}
