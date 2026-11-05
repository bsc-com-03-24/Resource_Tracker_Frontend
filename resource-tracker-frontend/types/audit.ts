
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
