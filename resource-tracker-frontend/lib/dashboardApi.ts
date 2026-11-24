export type DashboardAnalytics = {
  departmentId: number | null;
  requestsByStatus: Record<string, number>;
  inventory: {
    internalResourceCount: number;
    onHandQuantity: number;
    reservedQuantity: number;
    unavailableQuantity: number;
    availableQuantity: number;
    issuedQuantity: number;
    utilisationRate: number;
  };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export async function getDashboardAnalytics(): Promise<DashboardAnalytics> {
  const response = await fetch('/api/v1/dashboard/analytics', {
    credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' },
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(data) && typeof data.message === 'string' ? data.message : `Dashboard request failed (${response.status}).`;
    throw new Error(message);
  }
  if (!isRecord(data) || !(typeof data.departmentId === 'number' || data.departmentId === null) || !isRecord(data.requestsByStatus) || !isRecord(data.inventory)) {
    throw new Error('The backend returned an invalid dashboard analytics response.');
  }
  const requestsByStatus: Record<string, number> = {};
  for (const [status, count] of Object.entries(data.requestsByStatus)) {
    if (typeof count !== 'number') throw new Error('The backend returned invalid request analytics.');
    requestsByStatus[status] = count;
  }
  const inventory = data.inventory;
  const inventoryFields = ['internalResourceCount', 'onHandQuantity', 'reservedQuantity', 'unavailableQuantity', 'availableQuantity', 'issuedQuantity', 'utilisationRate'] as const;
  if (inventoryFields.some((key) => typeof inventory[key] !== 'number')) throw new Error('The backend returned invalid inventory analytics.');
  return { departmentId: data.departmentId as number | null, requestsByStatus, inventory: inventory as DashboardAnalytics['inventory'] };
}

export function analyticsTotal(statuses: Record<string, number>): number {
  return Object.values(statuses).reduce((total, count) => total + count, 0);
}

export function analyticsStatus(statuses: Record<string, number>, ...names: string[]): number {
  const normalized = new Map(Object.entries(statuses).map(([name, count]) => [name.toUpperCase(), count]));
  return names.reduce((total, name) => total + (normalized.get(name) ?? 0), 0);
}
