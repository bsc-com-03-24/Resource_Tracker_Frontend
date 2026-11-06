// TEMPORARY MOCK DATA. Used only while NEXT_PUBLIC_API_URL is empty.
// Delete this file once the real backend is connected (and the import in api.ts).
import type { MovementType } from './types';
import type {
  HistoryEntry,
  ListParams,
  MovementInput,
  Resource,
  ResourceInput,
  ResourceList,
  ResourceWithHistory,
} from './types';
import { isLowStock } from './format';
import { PERMISSIONS, can, type InventoryAction } from './permissions';
import type { SessionUser } from '../useCurrentUser';

const r = (
  id: string, name: string, category: string, manufacturer: string, batchNumber: string,
  total: number, available: number, reorderLevel: number, department: string, updatedAt: string
): Resource => ({ id, name, category, manufacturer, batchNumber, total, available, reorderLevel, department, updatedAt });

let resources: Resource[] = [
  r('r1', 'Dell Latitude 14 laptop', 'Computing', 'Dell', 'B-2291', 40, 38, 5, 'Engineering', '2026-10-13T08:40:00'),
  r('r2', 'Cat6 network cable, 305 m', 'Networking', 'Belden', 'B-0905', 25, 3, 5, 'Infrastructure', '2026-10-13T09:12:00'),
  r('r3', '27 inch monitor', 'Computing', 'HP', 'B-1180', 30, 14, 5, 'Engineering', '2026-10-12T11:20:00'),
  r('r4', 'Network switch, 24-port', 'Networking', 'TP-Link', 'B-4402', 12, 5, 3, 'Infrastructure', '2026-10-12T09:05:00'),
  r('r5', 'Safety helmets', 'Safety gear', '3M', 'B-0061', 60, 4, 10, 'Operations', '2026-10-11T15:30:00'),
  r('r6', 'Printer toner, black', 'Office supplies', 'Brother', 'B-0077', 50, 21, 10, 'Administration', '2026-10-09T10:00:00'),
  r('r7', 'Projector', 'Audio visual', 'Epson', 'B-3310', 8, 6, 2, 'Marketing', '2026-10-07T13:45:00'),
  r('r8', 'USB-C docking station', 'Computing', 'Lenovo', 'B-1204', 20, 12, 4, 'Engineering', '2026-10-06T09:30:00'),
  r('r9', 'Ethernet crimping kit', 'Networking', 'Klein Tools', 'B-0412', 10, 2, 3, 'Infrastructure', '2026-10-05T14:10:00'),
  r('r10', 'Hi-vis vests', 'Safety gear', 'Portwest', 'B-0098', 80, 45, 15, 'Operations', '2026-10-03T08:15:00'),
  r('r11', 'A4 printing paper, box', 'Office supplies', 'Double A', 'B-0150', 100, 60, 20, 'Administration', '2026-10-02T16:00:00'),
  r('r12', 'Pop-up banner stand', 'Audio visual', 'Expolinc', 'B-0033', 6, 6, 1, 'Marketing', '2026-09-29T12:00:00'),
];

const h = (
  id: string, resourceId: string, date: string, type: MovementType, quantity: number,
  party: string, recordedBy: HistoryEntry['recordedBy'], department: string
): HistoryEntry => ({ id, resourceId, date, type, quantity, party, recordedBy, department });

let history: HistoryEntry[] = [
  h('h1', 'r1', '2026-10-13T08:40:00', 'Issued', 2, 'Team Alpha, project 14', 'department_manager', 'Engineering'),
  h('h2', 'r1', '2026-10-08T14:05:00', 'Received', 10, 'Supplier delivery, batch B-2291', 'managing_director', 'Engineering'),
  h('h3', 'r1', '2026-10-02T10:30:00', 'Allocated', 5, 'Engineering department', 'department_manager', 'Engineering'),
  h('h4', 'r1', '2026-09-29T16:12:00', 'Requested', 3, 'Team Beta, project 18', 'team_lead', 'Engineering'),
  h('h5', 'r2', '2026-10-13T09:12:00', 'Issued', 4, 'Network upgrade, project 21', 'department_manager', 'Infrastructure'),
  h('h6', 'r2', '2026-10-06T10:00:00', 'Received', 10, 'Supplier delivery, batch B-0905', 'managing_director', 'Infrastructure'),
  h('h7', 'r3', '2026-10-12T11:20:00', 'Allocated', 4, 'Team Alpha, project 14', 'department_manager', 'Engineering'),
  h('h8', 'r3', '2026-10-01T09:00:00', 'Requested', 4, 'Team Alpha, project 14', 'team_lead', 'Engineering'),
  h('h9', 'r5', '2026-10-11T15:30:00', 'Issued', 6, 'Site safety week', 'department_manager', 'Operations'),
];

let nextId = 100;
const wait = () => new Promise((resolve) => setTimeout(resolve, 200));
const unique = (values: string[]) => Array.from(new Set(values)).sort();

function inScope(user: SessionUser, res: Resource): boolean {
  return PERMISSIONS[user.role].resourceScope === 'all' || res.department === user.department;
}

// Mirrors what the real server does: the UI hides buttons, the server refuses.
function require(user: SessionUser, action: InventoryAction) {
  if (!can(user.role, action)) throw new Error('You do not have permission to do that.');
}

function find(user: SessionUser, id: string): Resource {
  const res = resources.find((x) => x.id === id);
  if (!res || !inScope(user, res)) throw new Error('Resource not found.');
  return res;
}

function record(res: Resource, type: MovementType, input: MovementInput, user: SessionUser) {
  const now = new Date().toISOString();
  res.updatedAt = now;
  history = [
    { id: `h${nextId++}`, resourceId: res.id, date: now, type, quantity: input.quantity, party: input.party, recordedBy: user.role, department: res.department },
    ...history,
  ];
}

export async function mockList(p: ListParams, user: SessionUser): Promise<ResourceList> {
  await wait();
  const scoped = resources.filter((x) => inScope(user, x));
  const q = p.q.trim().toLowerCase();
  const matches = scoped
    .filter(
      (x) =>
        (!q || x.name.toLowerCase().includes(q)) &&
        (!p.category || x.category === p.category) &&
        (!p.department || x.department === p.department) &&
        (!p.lowStock || isLowStock(x))
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const ids = new Set(scoped.map((x) => x.id));
  const scopedHistory = history.filter((x) => ids.has(x.resourceId));
  const count = (t: MovementType) => scopedHistory.filter((x) => x.type === t).length;
  const start = (p.page - 1) * p.pageSize;
  return {
    items: matches.slice(start, start + p.pageSize).map((x) => ({ ...x })),
    total: matches.length,
    page: p.page,
    pageSize: p.pageSize,
    lowStockCount: scoped.filter(isLowStock).length,
    summary: {
      resources: scoped.length,
      requested: count('Requested'),
      issued: count('Issued'),
      allocated: count('Allocated'),
      received: count('Received'),
    },
    facets: {
      categories: unique(scoped.map((x) => x.category)),
      departments: unique(scoped.map((x) => x.department)),
    },
  };
}

export async function mockGet(id: string, user: SessionUser): Promise<ResourceWithHistory> {
  await wait();
  require(user, 'view');
  const res = find(user, id);
  const scope = PERMISSIONS[user.role].historyScope;
  const entries = history.filter(
    (x) =>
      x.resourceId === id &&
      (scope === 'all' ||
        (scope === 'department' && x.department === user.department) ||
        (scope === 'own' && x.recordedBy === user.role))
  );
  return { resource: { ...res }, history: entries.map((x) => ({ ...x })) };
}

export async function mockAdd(input: ResourceInput, user: SessionUser): Promise<Resource> {
  await wait();
  require(user, 'addResource');
  const res: Resource = {
    ...input,
    id: `r${nextId++}`,
    available: input.total,
    updatedAt: new Date().toISOString(),
  };
  resources = [res, ...resources];
  return { ...res };
}

export async function mockEdit(id: string, input: ResourceInput, user: SessionUser): Promise<Resource> {
  await wait();
  require(user, 'editResource');
  const res = find(user, id);
  const diff = input.total - res.total;
  Object.assign(res, input);
  res.available = Math.min(res.total, Math.max(0, res.available + diff));
  res.updatedAt = new Date().toISOString();
  return { ...res };
}

export async function mockAllocate(id: string, input: MovementInput, user: SessionUser): Promise<Resource> {
  await wait();
  require(user, 'allocate');
  const res = find(user, id);
  if (input.quantity > res.available) throw new Error(`Only ${res.available} available.`);
  res.available -= input.quantity;
  record(res, 'Allocated', input, user);
  return { ...res };
}

export async function mockReturn(id: string, input: MovementInput, user: SessionUser): Promise<Resource> {
  await wait();
  require(user, 'recordReturn');
  const res = find(user, id);
  if (res.available + input.quantity > res.total) {
    throw new Error(`That would exceed the total of ${res.total}.`);
  }
  res.available += input.quantity;
  record(res, 'Returned', input, user);
  return { ...res };
}
