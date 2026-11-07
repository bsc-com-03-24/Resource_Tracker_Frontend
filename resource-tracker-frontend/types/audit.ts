
export const AUDIT_ACTIONS = [
  "AUTH_LOGIN",
  "AUTH_LOGOUT",
  "AUTH_LOGIN_FAILED",
  "AUTH_CREDENTIALS_CHANGED",
  "AUTH_ACCOUNT_LOCKED",
  "AUTH_ACCOUNT_UNLOCKED",
  "USER_CREATED",
  "USER_UPDATED",
  "USER_ROLE_UPDATED",
  "USER_ARCHIVED",
  "USER_RESTORED",
  "DEPARTMENT_CREATED",
  "DEPARTMENT_UPDATED",
  "DEPARTMENT_ARCHIVED",
  "DEPARTMENT_RESTORED",
  "PROJECT_CREATED",
  "PROJECT_UPDATED",
  "PROJECT_ARCHIVED",
  "PROJECT_RESTORED",
  "TEAM_CREATED",
  "TEAM_UPDATED",
  "TEAM_ARCHIVED",
  "TEAM_RESTORED",
  "VENDOR_CREATED",
  "VENDOR_UPDATED",
  "VENDOR_ARCHIVED",
  "VENDOR_RESTORED",
  "REQUEST_RECEIVED",
  "REQUEST_COMPLETED",
  "REQUEST_FAILED",
  "REFERENCE_DATA_CREATED",
  "REFERENCE_DATA_UPDATED",
  "REFERENCE_DATA_ARCHIVED",
  "REFERENCE_DATA_RESTORED",
  "ROUTE_CREATED",
  "ROUTE_UPDATED",
  "ROUTE_ASSIGNED",
  "ROUTE_REMOVED",
  "REPORT_GENERATED",
  "REPORT_EXPORTED",
  "REPORT_ACCESS_DENIED",
  "RESOURCE_CREATED",
  "RESOURCE_UPDATED",
  "RESOURCE_ARCHIVED",
  "RESOURCE_RESTORED",
  "INVENTORY_CREATED",
  "INVENTORY_UPDATED",
  "INVENTORY_ADJUSTED",
  "INVENTORY_RESERVED",
  "INVENTORY_ISSUED",
  "INVENTORY_RETURNED",
  "RESERVATION_CANCELLED",
  "WAITLIST_ADDED",
  "WAITLIST_REMOVED",
  "WAITLIST_FULFILLED",
  "BUDGET_CREATED",
  "BUDGET_UPDATED",
  "BUDGET_ALLOCATION_CHANGED",
  "POLICY_OVERRIDE_CREATED",
  "POLICY_OVERRIDE_APPROVED",
  "POLICY_OVERRIDE_REJECTED",
  "POLICY_OVERRIDE_REMOVED",
] as const;

export interface AuditEntry {
  id: number;
  occurredAt: string;
  actorId: number | null;
  actorRole: string;
  action: string;
  itemType: string;
  itemId: string;
  previousState: string | null;
  newState: string | null;
  comment: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  changedFields: string | null;
  correlationId: string;
}

export interface AuditSort {
  unsorted: boolean;
  empty: boolean;
  sorted: boolean;
}

export interface AuditPageable {
  unpaged: boolean;
  pageNumber: number;
  offset: number;
  sort: AuditSort;
  paged: boolean;
  pageSize: number;
}

export interface AuditPageResponse {
  totalPages: number;
  totalElements: number;
  size: number;
  content: AuditEntry[];
  number: number;
  sort: AuditSort;
  pageable: AuditPageable;
  numberOfElements: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface AuditFilters {
  page?: number;
  size?: number;
  actorId?: number;
  action?: string;
  itemType?: string;
  itemId?: string;
  from?: string;
  to?: string;
}
