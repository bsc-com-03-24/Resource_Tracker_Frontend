import type { Role } from '../auth';

export type MovementType =
  | 'Requested'
  | 'Allocated'
  | 'Received'
  | 'Issued'
  | 'Returned'
  | 'REGISTERED'
  | 'RESERVED'
  | 'RETURN_SUBMITTED'
  | 'RETURNED'
  | 'CORRECTED'
  | 'TRANSFERRED'
  | 'DISPOSED'
  | (string & {});

export type TrackingMethod = 'QUANTITY' | 'INDIVIDUAL';

export type AssetStatus =
  | 'AVAILABLE'
  | 'RESERVED'
  | 'ISSUED'
  | 'RETURN_PENDING'
  | 'DAMAGED'
  | 'MISSING'
  | 'DISPOSED';

export type AssetCounts = {
  totalRegistered: number;
  available: number;
  reserved: number;
  issued: number;
  damaged: number;
  missing: number;
  disposed: number;
  returnPending: number;
};

export type ResourceAsset = {
  id: number;
  resourceId: number;
  assetCode: string;
  serialNumber: string | null;
  status: AssetStatus;
  location: string | null;
  assignedUserId: number | null;
  createdAt: string | null;
};

export type AssetMovement = {
  id: number;
  type: string;
  previousStatus: AssetStatus | null;
  newStatus: AssetStatus;
  previousLocation: string | null;
  newLocation: string | null;
  reason: string;
  actorId: number;
  createdAt: string | null;
  relatedIssueId: number | null;
  relatedReturnId: number | null;
  previousAssignedUserId: number | null;
  newAssignedUserId: number | null;
};

export type AssetRegistrationInput = {
  assetCode: string;
  serialNumber?: string;
  location?: string;
};

export type AssetStatusCorrection = {
  assetId: number;
  status: AssetStatus;
};

export type Resource = {
  id: string;
  code: string;
  name: string;
  manufacturer: string;
  category: string;
  total: number;
  available: number;
  reorderLevel: number;
  department: string;
  updatedAt: string;
  type: string;
  trackingMethod?: 'QUANTITY' | 'INDIVIDUAL';
  unitOfMeasure: string;
  description: string;
  active: boolean;
  reserved: number;
  unavailable: number;
  departmentId?: number;
  location: string;
  status: string;
  preferredVendorId?: number | null;
  preferredVendor: string;
  trackingMethod: TrackingMethod;
  assetCounts: AssetCounts | null;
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
  assetId?: number | null;
  assetCode?: string | null;
  reason?: string | null;
  previousAssetStatus?: string | null;
  newAssetStatus?: string | null;
  previousLocation?: string | null;
  newLocation?: string | null;
  previousAssignedUserId?: number | null;
  newAssignedUserId?: number | null;
};

export type Summary = {
  resources?: number;
  requested?: number;
  allocated?: number;
  received?: number;
};

export type ResourceList = {
  content: Resource[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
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
  size: number;
};

export type ResourceWithHistory = {
  resource: Resource;
  history: HistoryEntry[];
  assets: ResourceAsset[];
};

export type ResourceInput = {
  name: string;
  type: string;
  category: string;
  unitOfMeasure: string;
  description: string;
  location?: string;
  preferredVendorId?: number | null;
  active: boolean;
  reorderLevel: number;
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
  trackingMethod: TrackingMethod;
  category: ResourceCategory;
  unitOfMeasure: UnitOfMeasure;
  quantity?: number;
  description?: string;
  location?: string;
  reorderLevel?: number;
  preferredVendorId?: number;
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
