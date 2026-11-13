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
  vendorId?: number;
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

export const RESOURCE_TYPES = ['INTERNAL', 'EXTERNAL'] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const RESOURCE_CATEGORIES = [
  'CONSUMABLE',
  'EQUIPMENT',
  'SOFTWARE',
  'OTHER',
] as const;
export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export const UNITS_OF_MEASURE = [
  'unit',
  'dozen',
  'pair',
  'set',
  'pack',
  'box',
  'bottle',
  'cartridge',
  'roll',
  'ream',
  'gram',
  'kilogram',
  'milliliter',
  'liter',
  'meter',
  'centimeter',
  'license',
  'user',
  'seat',
  'month',
  'day',
] as const;
export type UnitOfMeasure = (typeof UNITS_OF_MEASURE)[number];

export const RESOURCE_CATEGORY_UNITS: Record<ResourceCategory, readonly UnitOfMeasure[]> = {
  CONSUMABLE: [
    'unit',
    'dozen',
    'pack',
    'box',
    'bottle',
    'cartridge',
    'roll',
    'ream',
    'gram',
    'kilogram',
    'milliliter',
    'liter',
  ],
  EQUIPMENT: ['unit', 'dozen', 'pair', 'set'],
  SOFTWARE: ['license', 'user', 'seat', 'month'],
  OTHER: [
    'unit',
    'dozen',
    'pair',
    'set',
    'pack',
    'box',
    'gram',
    'kilogram',
    'milliliter',
    'liter',
    'meter',
    'centimeter',
    'day',
  ],
};

export type CreateResourceInput = {
  name: string;
  type: ResourceType;
  category: ResourceCategory;
  unitOfMeasure: UnitOfMeasure;
  quantity?: number;
  description?: string;
  location?: string;
  reorderLevel?: number;
  preferredVendorId?: number;
  departmentId?: number;
};

export function isResourceType(value: string): value is ResourceType {
  return RESOURCE_TYPES.some((type) => type === value);
}

export function isResourceCategory(value: string): value is ResourceCategory {
  return RESOURCE_CATEGORIES.some((category) => category === value);
}

export function isUnitOfMeasure(value: string): value is UnitOfMeasure {
  return UNITS_OF_MEASURE.some((unit) => unit === value);
}

export function isUnitAllowedForCategory(
  category: ResourceCategory,
  unit: UnitOfMeasure,
): boolean {
  return RESOURCE_CATEGORY_UNITS[category].includes(unit);
}

export type MovementInput = {
  quantity: number;
  party: string;
};
