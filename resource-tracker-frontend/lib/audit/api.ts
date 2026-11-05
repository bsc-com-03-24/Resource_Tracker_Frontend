
import type { AuditFilters, AuditPageResponse } from "@/types/audit";

export async function getAuditEntries(
  filters: AuditFilters = {}
): Promise<AuditPageResponse> {
  const params = new URLSearchParams();

  if (filters.page !== undefined) {
    params.set("page", String(filters.page));
  }

  if (filters.size !== undefined) {
    params.set("size", String(filters.size));
  }

  if (filters.actorId !== undefined) {
    params.set("actorId", String(filters.actorId));
  }

  if (filters.action) {
    params.set("action", filters.action);
  }

  if (filters.itemType) {
    params.set("itemType", filters.itemType);
  }

  if (filters.itemId !== undefined) {
    params.set("itemId", String(filters.itemId));
  }

  if (filters.from) {
    params.set("from", filters.from);
  }

  if (filters.to) {
    params.set("to", filters.to);
  }

  const response = await fetch(
    `/api/audit/entries?${params.toString()}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.message || `Failed to load audit entries (${response.status}).`
    );
  }

  return data as AuditPageResponse;
}
