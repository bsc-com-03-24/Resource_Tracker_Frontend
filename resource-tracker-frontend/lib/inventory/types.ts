import type { Role } from '../auth';

export type MovementType =
  | 'Requested'
  | 'Allocated'
  | 'Received'
  | 'Issued'
  | 'Returned';

export type Resource = {
  id: string;
  name: string;
  category: string;
  manufacturer: string;
  batchNumber: string;
  total: number;
  available: number;
  reorderLevel: number;
  department: string;
  updatedAt: string;
  type: string;
  unitOfMeasure: string;
  description: string;
  active: boolean;
  reserved: number;
  unavailable: number;
  departmentId?: number;
  location: string;
  status: string;
  preferredVendorId?: number | null;
};

export type HistoryEntry = {
  id: string;
  resourceId: string;
  date: string;
  type: MovementType;
  quantity: number;
  party: string;
  recordedBy?: Role;
  department: string;
};

export type Summary = {
  resources?: number;
  requested?: number;
  allocated?: number;
  received?: number;
};

export type ResourceList = {
  items: Resource[];
  total: number;
  page: number;
  pageSize: number;
  lowStockCount?: number;
  summary: Summary;
  facets: { categories: string[]; departments: string[] };
};

export type ListParams = {
  q: string;
  category: string;
  department: string;
  lowStock: boolean;
  page: number;
  pageSize: number;
};

export type ResourceWithHistory = {
  resource: Resource;
  history: HistoryEntry[];
};

export type ResourceInput = {
  name: string;
  category: string;
  manufacturer: string;
  batchNumber: string;
  department: string;
  total: number;
  reorderLevel: number;
  type?: string;
  unitOfMeasure?: string;
  description?: string;
  location?: string;
};

export type MovementInput = {
  quantity: number;
  party: string;
};
