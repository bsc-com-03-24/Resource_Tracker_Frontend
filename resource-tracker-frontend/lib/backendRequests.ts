
import type { ResourceRequest, RequestStatus } from "@/types/request";

interface BackendLineItem {
  description?: string;
  quantity?: number;
}

interface BackendRequest {
  requestId: number;
  requestNumber?: string;
  departmentId?: number;
  projectId?: number;
  teamId?: number;
  vendorId?: number | null;
  requesterId?: number;
  assignedManagerId?: number | null;
  requiredDate?: string;
  status: string;
  createdAt?: string;
  lineItems?: BackendLineItem[];
}

interface BackendPage {
  content: BackendRequest[];
}

function mapStatus(status: string): RequestStatus {
  const statuses: Record<string, RequestStatus> = {
    PENDING: "pending",
    UNDER_REVIEW: "under_review",
    APPROVED: "approved",
    REJECTED: "rejected",
    QUERIED: "queried",
    CANCELLED: "cancelled",
    FULFILLED: "fulfilled",
  };

  return statuses[status.toUpperCase()] ?? "pending";
}

function mapRequest(request: BackendRequest): ResourceRequest {
  const items = request.lineItems ?? [];

  return {
    id: request.requestNumber || String(request.requestId),
    itemDescription:
      items
        .map((item) => item.description)
        .filter((description): description is string =>
          Boolean(description)
        )
        .join(", ") || "No item description",
    quantity: items.reduce(
      (total, item) => total + (Number(item.quantity) || 0),
      0
    ),
    description: "",
    justification: "Other",
    resourceId: "",
    resourceSource: "internal",
    manufacturer: "",
    vendorId: request.vendorId != null ? String(request.vendorId) : "",
    projectId: request.projectId != null ? String(request.projectId) : "",
    teamId: request.teamId != null ? String(request.teamId) : "",
    vendor:
      request.vendorId != null
        ? `Vendor #${request.vendorId}`
        : "Not specified",
    department:
      request.departmentId != null
        ? `Department #${request.departmentId}`
        : "Not specified",
    project:
      request.projectId != null
        ? `Project #${request.projectId}`
        : "Not specified",
    team:
      request.teamId != null ? `Team #${request.teamId}` : "Not specified",
    date: (request.requiredDate || request.createdAt || "").slice(0, 10),
    requiredDate: (request.requiredDate || "").slice(0, 10),
    fulfilmentPreference: "Deliver to team",
    status: mapStatus(request.status),
    requester:
      request.requesterId != null
        ? `Requester #${request.requesterId}`
        : "Unknown requester",
    assignedApprover:
      request.assignedManagerId != null
        ? `Manager #${request.assignedManagerId}`
        : "Unassigned",
    comments: [],
    history: [],
    createdAt: request.createdAt ?? "",
  };
}

export async function getBackendRequests(): Promise<ResourceRequest[]> {
  const response = await fetch(
    "/api/requests?page=0&size=100&sort=createdAt&direction=desc",
    {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const body = await response.json().catch(() => null);

    throw new Error(
      body?.message || `Failed to load requests (${response.status})`
    );
  }

  const page = (await response.json()) as BackendPage;

  if (!Array.isArray(page.content)) {
    throw new Error("The backend returned an unexpected requests response.");
  }

  return page.content.map(mapRequest);
}
