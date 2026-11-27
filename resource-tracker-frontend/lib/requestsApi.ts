import type {
  Priority,
  RequestInput,
  RequestStatus,
  ResourceRequest,
  ReturnInput,
} from "@/types/request";

type R = Record<string, unknown>;

export interface ApprovedLineItem {
  lineItemId: number;
  quantity: number;
  expectedFulfillmentDate?: string;
  approvedDurationDays?: number;
}

export interface ApprovalDecision {
  commentApproval: string;
  approvedQuantities: ApprovedLineItem[];
}

const obj = (v: unknown): R => (v && typeof v === "object" ? (v as R) : {});
const text = (v: unknown, fallback = "") =>
  typeof v === "string" || typeof v === "number" ? String(v) : fallback;
const firstText = (...values: unknown[]) =>
  values.map((value) => text(value)).find((value) => value.trim()) ?? "";
const num = (v: unknown, fallback = 0) =>
  typeof v === "number" ? v : fallback;
const integerIds = (value: unknown, label: string): number[] => {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw new Error(`The backend returned invalid ${label}.`);
  }
  const ids: number[] = [];
  for (const id of value) {
    if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) {
      throw new Error(`The backend returned invalid ${label}.`);
    }
    ids.push(id);
  }
  return ids;
};

const statuses: Record<string, RequestStatus> = {
  PENDING: "pending",
  APPROVED: "approved",
  PARTIALLY_APPROVED: "partially_approved",
  COMPLETED: "completed",
  REJECTED: "rejected",
  QUERIED: "queried",
  WAITLISTED: "waitlisted",
  CANCELLED: "cancelled",
};

const statusCode: Record<string, string> = {
  pending: "PENDING",
  approved: "APPROVED",
  partially_approved: "PARTIALLY_APPROVED",
  completed: "COMPLETED",
  rejected: "REJECTED",
  queried: "QUERIED",
  waitlisted: "WAITLISTED",
  cancelled: "CANCELLED",
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      response.status === 403
        ? "You do not have permission to access this resource."
        : (data?.message ??
            data?.error ??
            `Request failed (${response.status}).`),
    );
  }

  return data as T;
}

function mapRequest(value: unknown): ResourceRequest {
  const request = obj(value);

  if (
    typeof request.requestId !== "number" ||
    typeof request.status !== "string" ||
    !Array.isArray(request.lineItems)
  ) {
    throw new Error(
      "The backend returned an invalid resource request response.",
    );
  }

  const requestPayload = obj(request.payload);

  const rawJustification = firstText(
    request.justification,
    requestPayload.justification,
  );
  const justificationSeparator = rawJustification.indexOf(":");
  const justification =
    justificationSeparator < 0
      ? rawJustification
      : rawJustification.slice(0, justificationSeparator).trim();
  const descriptionFromJustification =
    justificationSeparator < 0
      ? ""
      : rawJustification.slice(justificationSeparator + 1).trim();

  const payloadLineItems = Array.isArray(requestPayload.lineItems)
    ? requestPayload.lineItems.map(obj)
    : [];

  const items = request.lineItems.map((item, index) => ({
    ...payloadLineItems[index],
    ...obj(item),
  }));

  const status = statuses[request.status.toUpperCase()];

  if (!status) {
    throw new Error(`Unsupported request status: ${request.status}`);
  }

  const priority =
    typeof request.priority === "string" ? request.priority.toLowerCase() : "";

  // Only quantities explicitly approved by the backend count as approved.
  const lineIds = items.flatMap((item) => {
    const approvedQuantity = num(item.approvedQuantity);

    if (typeof item.lineItemId !== "number" || approvedQuantity <= 0) {
      return [];
    }

    return [
      {
        lineItemId: item.lineItemId,
        quantity: approvedQuantity,
      },
    ];
  });

  const first = items[0] ?? {};
  const firstResourceId = firstText(
    first.resourceId,
    first.resource_id,
    obj(first.resource).resourceId,
    obj(first.resource).id,
    request.resourceId,
  );
  const external =
    first.type === "EXTERNAL" ||
    first.fulfillmentPreference === "EXTERNAL" ||
    first.fulfilmentPreference === "EXTERNAL";

  const requestTeam = obj(request.team);
  const requestProject = obj(request.project);

  const teamId = firstText(
    request.teamId,
    requestTeam.id,
    requestPayload.teamId,
  );

  const teamName = text(
    request.teamName,
    typeof request.team === "string" ? request.team : text(requestTeam.name),
  );
  const projectName = text(
    request.projectName,
    typeof request.project === "string"
      ? request.project
      : text(requestProject.name),
  );

  const requesterObject = obj(request.requester);
  const createdAt = text(request.createdAt);
  const requiredDate = firstText(
    request.requiredDate,
    requestPayload.requiredDate,
  );

  const requestNumber = firstText(
    request.requestNumber,
    request.requestCode,
    `REQ-${request.requestId}`,
  );

  const requestedLineItems: ResourceRequest["requestedLineItems"] = items.map(
    (item) => {
      const resource = obj(item.resource);

      return {
        lineItemId:
          typeof item.lineItemId === "number" ? item.lineItemId : null,

        name: firstText(
          resource.name,
          resource.description,
          item.resourceName,
          item.itemName,
          item.name,
          item.description,
          "",
        ),

        quantity: num(item.quantity),

        resourceId: text(
          resource.resourceId ?? resource.id ?? item.resourceId ?? item.resource_id,
        ),

        requestedDurationDays:
          typeof item.requestedDurationDays === "number"
            ? item.requestedDurationDays
            : undefined,
      };
    },
  );

  const approvedLineItems: ResourceRequest["approvedLineItems"] =
    requestedLineItems.map(({ lineItemId, name }, index) => ({
      lineItemId,
      name,
      quantity: num(items[index]?.approvedQuantity),
    }));

  return {
    id: String(request.requestId),
    requestNumber,
    itemDescription: requestedLineItems[0]?.name ?? requestNumber,
    description: firstText(
      request.description,
      requestPayload.description,
      descriptionFromJustification,
    ),
    justification: justification as ResourceRequest["justification"],
    quantity: items.reduce((sum, item) => sum + num(item.quantity), 0),
    resourceId: firstResourceId,
    resourceSource: external ? "external" : "internal",
    manufacturer: text(first.manufacturer),
    vendorId: text(first.vendorId),
    vendor: "",
    projectId: firstText(
      request.projectId,
      requestProject.id,
      requestPayload.projectId,
    ),
    project: projectName,
    teamId,
    team: teamName,
    department: "",
    fulfilmentPreference: external ? "External request" : "Internal request",
    requiredDate,
    date: createdAt ? createdAt.slice(0, 10) : "",
    status,
    requester: text(
      request.requesterName,
      text(requestedRequesterName(requesterObject), text(request.requester)),
    ),
    assignedApprover: "",
    comments: [],
    history: [],
    createdAt,
    priority: ["low", "medium", "high", "critical"].includes(priority)
      ? (priority as Priority)
      : undefined,
    approvalQuantities: lineIds.length ? lineIds : undefined,
    requestedLineItems,
    approvedLineItems,
  };
}

function requestedRequesterName(value: R): string {
  return text(value.name, text(value.fullName, text(value.email)));
}

function mapHistory(value: unknown): ResourceRequest["history"] {
  if (!Array.isArray(value)) {
    throw new Error(
      "The backend returned an invalid request history response.",
    );
  }

  return value.map((entry, index) => {
    const item = obj(entry);

    if (typeof item.eventType !== "string") {
      throw new Error("The backend returned an invalid request history entry.");
    }

    return {
      id: text(item.id, String(index)),
      action:
        [item.fromStatus, item.toStatus]
          .filter((part): part is string => typeof part === "string")
          .join(" → ") || item.eventType,
      by: item.actorId == null ? text(item.actorType) : String(item.actorId),
      note: typeof item.comment === "string" ? item.comment : undefined,
      at: typeof item.createdAt === "string" ? item.createdAt : "",
    };
  });
}

function mapComments(value: unknown): ResourceRequest["comments"] {
  if (!Array.isArray(value)) {
    throw new Error(
      "The backend returned an invalid request history response.",
    );
  }

  return value.flatMap((entry, index) => {
    const item = obj(entry);

    if (typeof item.comment !== "string" || !item.comment) return [];

    return [
      {
        id: text(item.id, String(index)),
        author:
          item.actorId == null ? text(item.actorType) : String(item.actorId),
        type: /query/i.test(text(item.eventType))
          ? ("query" as const)
          : ("response" as const),
        message: item.comment,
        createdAt: typeof item.createdAt === "string" ? item.createdAt : "",
      },
    ];
  });
}

export type RequestListFilters = {
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
  direction?: "asc" | "desc";
  status?: string;
  teamId?: string;
  projectId?: string;
  assignedManagerId?: string;
  needsReassignment?: boolean;
  from?: string;
  to?: string;
};

export type RequestPage = {
  content: ResourceRequest[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

async function resolveRequestListNames(
  requests: ResourceRequest[],
): Promise<ResourceRequest[]> {
  return Promise.all(
    requests.map(async (request) => {
      if (
        request.requestedLineItems?.length &&
        request.requestedLineItems.every((item) => item.name.trim())
      ) {
        return request;
      }

      const detailed = await getRequest(request.id);
      if (!detailed) return request;

      return {
        ...request,
        itemDescription: detailed.itemDescription || request.itemDescription,
        requestedLineItems: detailed.requestedLineItems,
        approvedLineItems: detailed.approvedLineItems,
      };
    }),
  );
}

export async function getRequests(
  filters: RequestListFilters = {},
): Promise<ResourceRequest[]> {
  const size = Math.min(100, Math.max(1, Math.floor(filters.size ?? 100)));
  let page = Math.max(0, Math.floor(filters.page ?? 0));

  const query = new URLSearchParams({
    size: String(size),
    sort: filters.sort ?? "createdAt",
    direction: filters.direction ?? "desc",
  });

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "" && value !== "all") {
      if (key === "page" || key === "size") continue;

      const normalized = String(value);

      query.set(
        key,
        key === "status"
          ? (statusCode[normalized] ?? normalized.toUpperCase())
          : normalized,
      );
    }
  }

  const requests: ResourceRequest[] = [];

  while (true) {
    query.set("page", String(page));

    const raw = await api<unknown>(`/requests?${query}`);
    const response = obj(raw);

    const values = Array.isArray(response.content) ? response.content : null;

    if (
      !values ||
      typeof response.page !== "number" ||
      typeof response.size !== "number" ||
      typeof response.totalElements !== "number" ||
      typeof response.totalPages !== "number" ||
      response.page !== page ||
      response.size < 1 ||
      response.totalPages < 0
    ) {
      throw new Error(
        "The backend returned an invalid paginated requests response.",
      );
    }

    requests.push(...values.map(mapRequest));

    if (response.totalPages === 0 || page + 1 >= response.totalPages) break;

    page = response.page + 1;
  }

  return resolveRequestListNames(requests);
}

export async function getRequestPage(
  filters: RequestListFilters = {},
): Promise<RequestPage> {
  const size = Math.min(100, Math.max(1, Math.floor(filters.size ?? 20)));
  const page = Math.max(0, Math.floor(filters.page ?? 0));
  const query = new URLSearchParams({
    size: String(size),
    sort: filters.sort ?? "createdAt",
    direction: filters.direction ?? "desc",
    page: String(page),
  });

  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "" || value === "all") continue;
    if (key === "page" || key === "size") continue;

    const normalized = String(value);
    query.set(
      key,
      key === "status"
        ? (statusCode[normalized] ?? normalized.toUpperCase())
        : normalized,
    );
  }

  const response = obj(await api<unknown>(`/requests?${query}`));
  const values = Array.isArray(response.content) ? response.content : null;
  if (
    !values ||
    typeof response.page !== "number" ||
    typeof response.size !== "number" ||
    typeof response.totalElements !== "number" ||
    typeof response.totalPages !== "number" ||
    response.page !== page ||
    response.size < 1 ||
    response.totalPages < 0
  ) {
    throw new Error(
      "The backend returned an invalid paginated requests response.",
    );
  }

  return {
    content: await resolveRequestListNames(values.map(mapRequest)),
    page: response.page,
    size: response.size,
    totalElements: response.totalElements,
    totalPages: response.totalPages,
  };
}

export async function getRequest(id: string): Promise<ResourceRequest | null> {
  try {
    const raw = await api<unknown>(`/requests/${encodeURIComponent(id)}`);
    const request = mapRequest(raw);

    const requestedLineItems = await Promise.all(
      (request.requestedLineItems ?? []).map(async (item) => {
        if (!item.resourceId || (item.name.trim() && !/^Resource(?: \d+)?$/.test(item.name))) {
          return item;
        }

        try {
          const response = obj(
            await api<unknown>(
              `/resources/${encodeURIComponent(item.resourceId)}`,
            ),
          );

          const resource = obj(response.resource);
          const name = firstText(response.name, resource.name);

          return name ? { ...item, name } : item;
        } catch {
          return item;
        }
      }),
    );

    request.requestedLineItems = requestedLineItems;

    request.itemDescription =
      requestedLineItems[0]?.name || request.itemDescription;

    request.resourceId =
      requestedLineItems[0]?.resourceId || request.resourceId;

    request.approvedLineItems = requestedLineItems.map((item, index) => ({
      lineItemId: item.lineItemId,
      name: item.name,
      quantity: request.approvedLineItems?.[index]?.quantity ?? 0,
    }));

    const historyResponse = await api<unknown>(
      `/requests/${encodeURIComponent(id)}/history`,
    );

    request.history = mapHistory(historyResponse);
    request.comments = mapComments(historyResponse);

    const oldestHistoryAt = request.history
      .map((entry) => entry.at)
      .filter((date) => date && !Number.isNaN(new Date(date).getTime()))
      .sort(
        (left, right) => new Date(left).getTime() - new Date(right).getTime(),
      )[0];

    if (
      (!request.date || Number.isNaN(new Date(request.date).getTime())) &&
      oldestHistoryAt
    ) {
      request.date = new Date(oldestHistoryAt).toISOString().slice(0, 10);
    }

    if (!request.createdAt && oldestHistoryAt) {
      request.createdAt = oldestHistoryAt;
    }

    return request;
  } catch (e) {
    if (e instanceof Error && /\(404\)/.test(e.message)) return null;
    throw e;
  }
}

export async function createRequest(
  input: RequestInput | { payload: NonNullable<RequestInput["payload"]> },
): Promise<ResourceRequest> {
  const p = input.payload;

  if (!p) throw new Error("Request payload is missing.");

  return mapRequest(
    await api("/requests", {
      method: "POST",
      body: JSON.stringify(p),
    }),
  );
}

export async function updateRequest(
  id: string,
  input: RequestInput,
): Promise<ResourceRequest> {
  const p = input.payload;

  if (!p) throw new Error("Request payload is missing.");

  return mapRequest(
    await api(`/requests/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({
        status: "PENDING",
        comment: input.description,
        lineItems: p.lineItems,
      }),
    }),
  );
}

async function updateStatus(
  id: string,
  status: string,
  extra: R = {},
): Promise<ResourceRequest> {
  return mapRequest(
    await api(`/requests/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ status, ...extra }),
    }),
  );
}

export async function cancelRequest(id: string) {
  return updateStatus(id, "CANCELLED");
}

export async function respondToQuery(id: string, message: string) {
  return updateStatus(id, "PENDING", { comment: message });
}

export async function setPriority(
  id: string,
  priority: Priority,
): Promise<ResourceRequest> {
  return mapRequest(
    await api(`/requests/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ priority: priority.toUpperCase() }),
    }),
  );
}

export async function approveRequest(
  id: string,
  decision: ApprovalDecision,
): Promise<ResourceRequest> {
  if (!decision.approvedQuantities.length) {
    throw new Error("Approve at least one resource line before submitting.");
  }

  for (const item of decision.approvedQuantities) {
    if (
      !Number.isInteger(item.lineItemId) ||
      item.lineItemId <= 0 ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      throw new Error(
        "The approval contains an invalid line item or quantity.",
      );
    }

    if (
      item.approvedDurationDays !== undefined &&
      (!Number.isInteger(item.approvedDurationDays) ||
        item.approvedDurationDays <= 0)
    ) {
      throw new Error("Approved duration must be a positive whole number.");
    }
  }

  return updateStatus(id, "APPROVED", {
    approvedQuantities: decision.approvedQuantities.map((item) => ({
      lineItemId: item.lineItemId,
      quantity: item.quantity,
      ...(item.expectedFulfillmentDate
        ? { expectedFulfillmentDate: item.expectedFulfillmentDate }
        : {}),
      ...(item.approvedDurationDays !== undefined
        ? { approvedDurationDays: item.approvedDurationDays }
        : {}),
    })),
    ...(decision.commentApproval.trim()
      ? { commentApproval: decision.commentApproval.trim() }
      : {}),
  });
}

export async function rejectRequest(id: string, reason: string) {
  return updateStatus(id, "REJECTED", { commentApproval: reason });
}

export async function queryRequest(id: string, message: string) {
  return updateStatus(id, "QUERIED", { commentApproval: message });
}

export async function waitlistRequest(
  id: string,
  message: string,
): Promise<ResourceRequest> {
  return updateStatus(id, "WAITLISTED", {
    commentApproval: message,
  });
}

export type RequestBudgetReview = {
  departmentId: number;
  budget: number;
  committed: number;
  remaining: number;
  requestCost: number;
  exceedsBudget: boolean;
};

export type StockReturnReview = {
  returnId: number;
  quantity: number;
  condition: "USABLE" | "DAMAGED" | "LOST" | "QUARANTINED" | null;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  returnedBy: number;
  returnedAt: string | null;
  verifiedBy: number | null;
  verifiedAt: string | null;
  note: string | null;
  assetIds: number[];
};

export type ReturnExtension = {
  id: number;
  issueId: number;
  requestedReturnDate: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  decisionComment: string | null;
  requestedBy: number;
  decidedBy: number | null;
  createdAt: string | null;
  decidedAt: string | null;
};

export type StockIssue = {
  issueId: number;
  requestId: number;
  requestNumber: string;
  lineItemId: number;
  resourceId: number | null;
  resourceDescription: string;
  fulfillmentPreference: "INTERNAL" | "EXTERNAL";
  returnTrackingEnabled: boolean;
  teamId: number;
  teamName: string;
  quantity: number;
  returnedQuantity: number;
  outstandingQuantity: number;
  assetIds: number[];
  expectedReturnDate: string | null;
  returns: StockReturnReview[];
  extensions: ReturnExtension[];
};

export type StockIssueRequest = {
  lineItemId: number;
  quantity: number;
  assetIds?: number[];
};

export type IssueWorkflowRequest =
  | {
      action: "SUBMIT_RETURN";
      issueId: number;
      quantity: number;
      assetIds?: number[];
      note?: string;
    }
  | {
      action: "VERIFY_RETURN";
      issueId: number;
      returnId: number;
      condition: "USABLE" | "DAMAGED" | "LOST" | "QUARANTINED";
      quantity?: number;
      assetIds?: number[];
      note?: string;
    }
  | {
      action: "REQUEST_EXTENSION";
      issueId: number;
      newExpectedReturnDate: string;
      reason: string;
    }
  | {
      action: "DECIDE_EXTENSION";
      issueId: number;
      extensionId: number;
      decision: "APPROVE" | "REJECT";
      comment?: string;
    };

export async function getRequestHistory(
  id: string,
): Promise<ResourceRequest["history"]> {
  return mapHistory(await api(`/requests/${encodeURIComponent(id)}/history`));
}

export async function getRequestBudget(
  id: string,
): Promise<RequestBudgetReview> {
  const value = obj(
    await api<unknown>(`/requests/${encodeURIComponent(id)}/budget`),
  );

  const numeric = [
    "departmentId",
    "budget",
    "committed",
    "remaining",
    "requestCost",
  ] as const;

  if (
    numeric.some((key) => typeof value[key] !== "number") ||
    typeof value.exceedsBudget !== "boolean"
  ) {
    throw new Error("The backend returned an invalid budget review response.");
  }

  return value as RequestBudgetReview;
}

export async function getRequestIssues(id: string): Promise<StockIssue[]> {
  const value = await api<unknown>(
    `/requests/${encodeURIComponent(id)}/issues`,
  );

  if (!Array.isArray(value)) {
    throw new Error("The backend returned an invalid issues response.");
  }

  return value.map((entry) => {
    const issue = obj(entry);

    const required = [
      "issueId",
      "requestId",
      "lineItemId",
      "teamId",
      "quantity",
      "returnedQuantity",
      "outstandingQuantity",
    ];

    if (
      required.some((key) => typeof issue[key] !== "number") ||
      !(
        typeof issue.resourceId === "number" ||
        issue.resourceId === null ||
        issue.resourceId === undefined
      ) ||
      (issue.fulfillmentPreference !== "INTERNAL" &&
        issue.fulfillmentPreference !== "EXTERNAL") ||
      !Array.isArray(issue.returns) ||
      !Array.isArray(issue.extensions)
    ) {
      throw new Error("The backend returned an invalid stock issue record.");
    }

    return {
      issueId: issue.issueId as number,
      requestId: issue.requestId as number,
      requestNumber: text(issue.requestNumber),
      lineItemId: issue.lineItemId as number,
      resourceId: typeof issue.resourceId === "number" ? issue.resourceId : null,
      resourceDescription: text(issue.resourceDescription),
      fulfillmentPreference: issue.fulfillmentPreference,
      returnTrackingEnabled: issue.returnTrackingEnabled === true,
      teamId: issue.teamId as number,
      teamName: text(issue.teamName),
      quantity: issue.quantity as number,
      returnedQuantity: issue.returnedQuantity as number,
      outstandingQuantity: issue.outstandingQuantity as number,
      expectedReturnDate:
        typeof issue.expectedReturnDate === "string"
          ? issue.expectedReturnDate
          : null,
      returns: issue.returns.map((entry) => {
        const item = obj(entry);

        if (
          typeof item.returnId !== "number" ||
          typeof item.quantity !== "number" ||
          (item.status !== "PENDING" &&
            item.status !== "VERIFIED" &&
            item.status !== "REJECTED") ||
          typeof item.returnedBy !== "number"
        ) {
          throw new Error("The backend returned an invalid return review.");
        }
        if (
          item.condition !== null &&
          item.condition !== undefined &&
          item.condition !== "USABLE" &&
          item.condition !== "DAMAGED" &&
          item.condition !== "LOST" &&
          item.condition !== "QUARANTINED"
        ) {
          throw new Error("The backend returned an invalid return condition.");
        }

        return {
          returnId: item.returnId,
          quantity: item.quantity,
          condition: item.condition ?? null,
          status: item.status,
          returnedBy: item.returnedBy,
          returnedAt:
            typeof item.returnedAt === "string" ? item.returnedAt : null,
          verifiedBy:
            typeof item.verifiedBy === "number" ? item.verifiedBy : null,
          verifiedAt:
            typeof item.verifiedAt === "string" ? item.verifiedAt : null,
          note: typeof item.note === "string" ? item.note : null,
          assetIds: Array.isArray(item.assetIds)
            ? item.assetIds.filter(
                (assetId): assetId is number =>
                  typeof assetId === "number" && Number.isSafeInteger(assetId),
              )
            : [],
        };
      }),
      extensions: issue.extensions.map((entry) => {
        const item = obj(entry);

        if (
          typeof item.id !== "number" ||
          typeof item.issueId !== "number" ||
          typeof item.requestedReturnDate !== "string" ||
          typeof item.reason !== "string" ||
          typeof item.status !== "string" ||
          typeof item.requestedBy !== "number"
        ) {
          throw new Error("The backend returned an invalid return extension.");
        }

        return {
          id: item.id,
          issueId: item.issueId,
          requestedReturnDate: item.requestedReturnDate,
          reason: item.reason,
          status: item.status as ReturnExtension["status"],
          decisionComment:
            typeof item.decisionComment === "string"
              ? item.decisionComment
              : null,
          requestedBy: item.requestedBy,
          decidedBy: typeof item.decidedBy === "number" ? item.decidedBy : null,
          createdAt: typeof item.createdAt === "string" ? item.createdAt : null,
          decidedAt: typeof item.decidedAt === "string" ? item.decidedAt : null,
        };
      }),
      assetIds: integerIds(issue.assetIds, "issue asset IDs"),
    };
  });
}

export async function createStockIssue(
  id: string,
  input: StockIssueRequest,
): Promise<{
  id: number;
  requestId: number;
  lineItemId: number;
  resourceId: number | null;
  quantity: number;
  returnedQuantity: number;
  receiver: { id: number; name: string } | null;
  expectedReturnDate: string | null;
  assetIds: number[];
}> {
  const value = obj(
    await api<unknown>(`/requests/${encodeURIComponent(id)}/issues`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );

  const fields = [
    "id",
    "requestId",
    "lineItemId",
    "quantity",
    "returnedQuantity",
  ];

  const receiver = value.receiver;

  if (
    fields.some((field) => typeof value[field] !== "number") ||
    !(typeof value.resourceId === "number" || value.resourceId === null || value.resourceId === undefined) ||
    (receiver != null &&
      (typeof receiver !== "object" || Array.isArray(receiver))) ||
    !(
      typeof value.expectedReturnDate === "string" ||
      value.expectedReturnDate === null ||
      value.expectedReturnDate === undefined
    )
  ) {
    throw new Error(
      "The backend returned an invalid stock issue creation response.",
    );
  }

  const receiverValue = obj(receiver);

  if (
    receiver != null &&
    (typeof receiverValue.id !== "number" ||
      typeof receiverValue.name !== "string")
  ) {
    throw new Error("The backend returned an invalid issue receiver.");
  }

  return {
    id: value.id as number,
    requestId: value.requestId as number,
    lineItemId: value.lineItemId as number,
    resourceId: typeof value.resourceId === "number" ? value.resourceId : null,
    quantity: value.quantity as number,
    returnedQuantity: value.returnedQuantity as number,
    receiver:
      receiver == null
        ? null
        : {
            id: receiverValue.id as number,
            name: receiverValue.name as string,
          },
    expectedReturnDate:
      typeof value.expectedReturnDate === "string"
        ? value.expectedReturnDate
        : null,
    assetIds: integerIds(value.assetIds, "issued asset IDs"),
  };
}

export async function returnResource(
  id: string,
  input: ReturnInput,
): Promise<ResourceRequest> {
  const issues = await getRequestIssues(id);
  const issue = input.issueId
    ? issues.find((item) => item.issueId === input.issueId)
    : issues.find((item) => item.outstandingQuantity > 0);

  if (!issue || issue.outstandingQuantity <= 0) {
    throw new Error("There is no issued quantity available to return.");
  }

  if (input.quantityReturned > issue.outstandingQuantity) {
    throw new Error("Return quantity exceeds the outstanding issued quantity.");
  }

  const assetIds = input.assetIds ?? [];
  if (issue.assetIds.length > 0) {
    const alreadyReturnedAssetIds = new Set(
      issue.returns.flatMap((returned) => returned.assetIds),
    );
    if (
      assetIds.length !== input.quantityReturned ||
      new Set(assetIds).size !== assetIds.length ||
      assetIds.some(
        (assetId) =>
          !issue.assetIds.includes(assetId) ||
          alreadyReturnedAssetIds.has(assetId),
      )
    ) {
      throw new Error("Select the exact issued assets being returned.");
    }
  } else if (assetIds.length > 0) {
    throw new Error("This issue does not support individual asset returns.");
  }

  await updateIssueWorkflow(id, {
    action: "SUBMIT_RETURN",
    issueId: issue.issueId,
    quantity: input.quantityReturned,
    ...(assetIds.length ? { assetIds } : {}),
    ...(input.remarks ? { note: input.remarks } : {}),
  });

  const updated = await getRequest(id);

  if (!updated) {
    throw new Error(
      "The return was submitted, but the request could not be reloaded.",
    );
  }

  return updated;
}

export async function verifyStockReturn(
  id: string,
  input: Extract<IssueWorkflowRequest, { action: "VERIFY_RETURN" }>,
): Promise<unknown> {
  return updateIssueWorkflow(id, input);
}

export async function requestReturnExtension(
  id: string,
  input: Extract<IssueWorkflowRequest, { action: "REQUEST_EXTENSION" }>,
): Promise<unknown> {
  return updateIssueWorkflow(id, input);
}

export async function decideReturnExtension(
  id: string,
  input: Extract<IssueWorkflowRequest, { action: "DECIDE_EXTENSION" }>,
): Promise<unknown> {
  return updateIssueWorkflow(id, input);
}

export async function updateIssueWorkflow(
  id: string,
  input: IssueWorkflowRequest,
): Promise<unknown> {
  const result = await api<unknown>(
    `/requests/${encodeURIComponent(id)}/issue`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    },
  );

  if (
    result !== null &&
    (typeof result !== "object" || Array.isArray(result))
  ) {
    throw new Error("The backend returned an invalid issue workflow response.");
  }

  return result;
}
