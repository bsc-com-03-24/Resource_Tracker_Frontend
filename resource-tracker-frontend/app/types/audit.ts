
export interface AuditEntry {
  id: number;
  occurredAt: string;
  actorId: number;
  actorRole: string;
  action: string;
  itemType: string;
  itemId: string;
  previousState: string;
  newState: string;
  comment: string;
  ipAddress: string;
  userAgent: string;
  changedFields: string;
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
