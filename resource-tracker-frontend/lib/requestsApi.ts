import {
  CANCELLABLE_STATUSES,
  EDITABLE_STATUSES,
  type Priority,
  type RequestInput,
  type ResourceRequest,
  type ReturnInput,
} from "@/types/request";

type ApiRequest = {
  requestId: number;
  requestNumber: string;
  requesterId: number;
  assignedManagerId: number | null;
  totalAmount: number;
  status: "PENDING" | "QUERIED" | "APPROVED" | "COMPLETED" | "REJECTED" | "WAITLISTED" | "CANCELLED";
  createdAt: string;
  teamId?: number;
  projectId?: number;
  department?: string;
  lineItems: Array<{
    lineItemId: number;
    resourceId?: number | null;
    quantity: number;
    availableQuantity: number | null;
    description?: string;
    fulfillmentPreference?: string;
  }>;
};

type ApiPage = { content: ApiRequest[] };

const requestInputPrefix = "resource-tracker:request-input:";
const requestInputCache = new Map<string, Partial<RequestInput>>();

function isStoredInput(value: unknown): value is Partial<RequestInput> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  const stringFields = [
    "itemDescription",
    "description",
    "justification",
    "resourceId",
    "manufacturer",
    "vendorId",
    "vendor",
    "projectId",
    "project",
    "teamId",
    "team",
    "department",
    "fulfilmentPreference",
    "requiredDate",
  ];

  return (
    stringFields.every((field) => typeof input[field] === "string") &&
    typeof input.quantity === "number" &&
    (input.resourceSource === "internal" || input.resourceSource === "external")
  );
}

function storedInput(id: string): Partial<RequestInput> | undefined {
  const cached = requestInputCache.get(id);
  if (cached) return cached;
  if (typeof window === "undefined") return undefined;

  try {
    const serialized = window.localStorage.getItem(`${requestInputPrefix}${id}`);
    if (!serialized) return undefined;
    const input: unknown = JSON.parse(serialized);
    if (!isStoredInput(input)) throw new Error("Saved request details have an invalid format.");
    requestInputCache.set(id, input);
    return input;
  } catch (error) {
    console.error(`Could not read saved details for request ${id}.`, error);
    return undefined;
  }
}

function saveInput(id: string, input: Partial<RequestInput>): void {
  requestInputCache.set(id, input);
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(`${requestInputPrefix}${id}`, JSON.stringify(input));
  } catch (error) {
    console.error(`Could not persist report details for request ${id}.`, error);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
    ...init,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const details =
      Array.isArray(body?.details) && body.details.length > 0
        ? ` ${body.details.join(" ")}`
        : "";
    throw new Error(
      typeof body?.message === "string"
        ? `${body.message}${details}`
        : `Request API returned HTTP ${response.status}.${details}`
    );
  }
  return response.status === 204 ? (undefined as T) : response.json() as Promise<T>;
}

function status(value: ApiRequest["status"]): ResourceRequest["status"] {
  if (value === "WAITLISTED") return "under_review";
  if (value === "COMPLETED") return "fulfilled";
  return value.toLowerCase() as ResourceRequest["status"];
}

function mapRequest(api: ApiRequest, fallback?: Partial<RequestInput>): ResourceRequest {
  const firstLine = api.lineItems[0];
  const isExternal =
    firstLine?.resourceId === null ||
    firstLine?.fulfillmentPreference?.toUpperCase() === "EXTERNAL";
  const quantity = fallback?.quantity ?? firstLine?.quantity ?? 0;
  const id = String(api.requestId);
  const now = api.createdAt || new Date().toISOString();

  return {
    itemDescription:
      fallback?.itemDescription ??
      firstLine?.description ??
      (firstLine ? `Resource ${firstLine.lineItemId}` : "Resource request"),
    description: fallback?.description ?? "",
    justification: fallback?.justification ?? "Other",
    quantity,
    resourceId:
      fallback?.resourceId ??
      (isExternal
        ? ""
        : firstLine
          ? String(firstLine.lineItemId)
          : ""),
    resourceSource:
      fallback?.resourceSource ??
      (isExternal ? "external" : "internal"),
    payload: fallback?.payload,
    unitPrice: fallback?.unitPrice,
    category: fallback?.category,
    batchNumber: fallback?.batchNumber,
    unitOfMeasure: fallback?.unitOfMeasure,
    manufacturer: fallback?.manufacturer ?? "",
    vendorId: fallback?.vendorId ?? "",
    vendor: fallback?.vendor ?? "",
    projectId: fallback?.projectId ?? (api.projectId != null ? String(api.projectId) : ""),
    project: fallback?.project ?? "",
    teamId: fallback?.teamId ?? (api.teamId != null ? String(api.teamId) : ""),
    team: fallback?.team ?? "",
    department: fallback?.department ?? api.department ?? "",
    fulfilmentPreference: fallback?.fulfilmentPreference ?? "",
    requiredDate: fallback?.requiredDate ?? now.slice(0, 10),
    id,
    date: now.slice(0, 10),
    status: status(api.status),
    requester: String(api.requesterId),
    assignedApprover: api.assignedManagerId ? String(api.assignedManagerId) : "",
    comments: [],
    history: [],
    createdAt: now,
  };
}

function method(method: string, body: unknown): RequestInit {
  return { method, body: JSON.stringify(body) };
}

export async function getRequests(): Promise<ResourceRequest[]> {
  const page = await request<ApiPage>("/requests?page=0&size=100&sort=createdAt&direction=desc");
  return page.content.map((item) => mapRequest(item, storedInput(String(item.requestId))));
}

export async function getRequest(id: string): Promise<ResourceRequest | null> {
  try {
    const item = await request<ApiRequest>(`/requests/${encodeURIComponent(id)}`);
    return mapRequest(item, storedInput(id));
  } catch (error) {
    if (error instanceof Error && error.message.includes("HTTP 404")) return null;
    throw error;
  }
}

export async function createRequest(input: RequestInput): Promise<ResourceRequest> {
  if (!input.payload) throw new Error("The request payload is missing.");
  const created = await request<ApiRequest>("/requests", method("POST", input.payload));
  saveInput(String(created.requestId), input);
  return mapRequest(created, input);
}

export async function updateRequest(id: string, input: RequestInput): Promise<ResourceRequest> {
  if (!EDITABLE_STATUSES.includes((await getRequestStatus(id)))) {
    throw new Error("This request can no longer be edited.");
  }
  const updated = await request<ApiRequest>(`/requests/${encodeURIComponent(id)}`, method("PUT", {
    status: "PENDING",
    lineItems: input.payload?.lineItems,
  }));
  saveInput(id, input);
  return mapRequest(updated, input);
}

async function getRequestStatus(id: string): Promise<ResourceRequest["status"]> {
  const current = await getRequest(id);
  if (!current) throw new Error("Request not found.");
  return current.status;
}

export async function cancelRequest(id: string): Promise<ResourceRequest> {
  const current = await getRequest(id);
  if (!current || !CANCELLABLE_STATUSES.includes(current.status)) {
    throw new Error("Only pending or queried requests can be cancelled.");
  }
  const updated = await request<ApiRequest>(`/requests/${encodeURIComponent(id)}`, method("PUT", { status: "CANCELLED" }));
  return mapRequest(updated, current);
}

export async function respondToQuery(id: string, message: string): Promise<ResourceRequest> {
  const trimmed = message.trim();
  if (trimmed.length < 1) throw new Error("A response is required.");
  const updated = await request<ApiRequest>(`/requests/${encodeURIComponent(id)}`, method("PUT", {
    status: "PENDING",
    comment: trimmed,
  }));
  return mapRequest(updated, storedInput(id));
}

export async function startReview(id: string): Promise<ResourceRequest> {
  throw new Error(`Review actions are managed by the backend workflow for request ${id}.`);
}

export async function setPriority(_id: string, _priority: Priority): Promise<ResourceRequest> {
  throw new Error("Priority is assigned by the backend review workflow.");
}

export async function approveRequest(id: string, note?: string): Promise<ResourceRequest> {
  const updated = await request<ApiRequest>(`/requests/${encodeURIComponent(id)}/decision`, method("POST", {
    decision: "APPROVE",
    comment: note?.trim() || null,
  }));
  return mapRequest(updated, storedInput(id));
}

export async function rejectRequest(id: string, reason: string): Promise<ResourceRequest> {
  const trimmed = reason.trim();
  if (trimmed.length < 3) throw new Error("A reason is required to reject a request.");
  const updated = await request<ApiRequest>(`/requests/${encodeURIComponent(id)}/decision`, method("POST", {
    decision: "REJECT",
    comment: trimmed,
  }));
  return mapRequest(updated, storedInput(id));
}

export async function queryRequest(id: string, message: string): Promise<ResourceRequest> {
  const trimmed = message.trim();
  if (trimmed.length < 1) throw new Error("A question is required.");
  const updated = await request<ApiRequest>(`/requests/${encodeURIComponent(id)}/decision`, method("POST", {
    decision: "QUERY",
    comment: trimmed,
  }));
  return mapRequest(updated, storedInput(id));
}

export async function returnResource(_id: string, _input: ReturnInput): Promise<ResourceRequest> {
  throw new Error("Returns are managed by the backend resource workflow.");
}

export async function confirmReturn(_id: string): Promise<ResourceRequest> {
  throw new Error("Returns are managed by the backend resource workflow.");
}
