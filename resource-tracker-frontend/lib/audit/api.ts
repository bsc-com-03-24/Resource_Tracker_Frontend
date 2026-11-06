
import type { AuditFilters, AuditPageResponse } from "@/types/audit";

function addFilters(params: URLSearchParams, filters: AuditFilters) {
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
}

async function fetchAuditPage(url: string): Promise<AuditPageResponse> {
  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.message || `Failed to load audit entries (${response.status}).`
    );
  }

  return data as AuditPageResponse;
}

export async function getAuditEntries(
  filters: AuditFilters = {}
): Promise<AuditPageResponse> {
  const params = new URLSearchParams();
  addFilters(params, filters);

  return fetchAuditPage(`/api/audit/entries?${params.toString()}`);
}

export async function getAuditEntriesByActions(
  actions: string[],
  filters: Pick<AuditFilters, "from" | "to" | "page" | "size">
): Promise<AuditPageResponse> {
  const params = new URLSearchParams();
  actions.forEach((action) => params.append("actions", action));
  addFilters(params, filters);

  return fetchAuditPage(`/api/audit/actions?${params.toString()}`);
}

export async function getAuditEntriesByActor(
  actorId: number,
  filters: Pick<AuditFilters, "from" | "to" | "page" | "size"> = {}
): Promise<AuditPageResponse> {
  const params = new URLSearchParams();
  addFilters(params, filters);

  return fetchAuditPage(
    `/api/audit/actors/${encodeURIComponent(String(actorId))}?${params.toString()}`
  );
}
