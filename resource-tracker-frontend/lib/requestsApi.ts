import { HistoryEntry, RequestInput, ResourceRequest } from "@/types/request";

const CURRENT_USER = "Team Lead (You)";
const DEFAULT_APPROVER = "Line Manager";

function entry(action: string, by: string, note?: string, at?: string): HistoryEntry {
  return {
    id: crypto.randomUUID(),
    action,
    by,
    note,
    at: at ?? new Date().toISOString(),
  };
}

let nextNumber = 5;

let requests: ResourceRequest[] = [
  {
    id: "REQ-001",
    itemDescription: "Dell 27-inch monitors",
    manufacturerLabel: "Dell U2723QE",
    price: 450,
    batchNumber: "B-2026-14",
    quantity: 4,
    vendor: "TechSupply Ltd",
    department: "Engineering",
    project: "Data Pipeline",
    team: "Data Engineering",
    priority: "medium",
    status: "pending",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    comments: [],
    history: [
      entry("Submitted", CURRENT_USER, undefined, "2026-10-05T09:00:00Z"),
      entry("Assigned to approver", "System", DEFAULT_APPROVER, "2026-10-05T09:00:05Z"),
    ],
    createdAt: "2026-10-05T09:00:00Z",
    date: "2026-10-05",
  },
  {
    id: "REQ-002",
    itemDescription: "GPU server rack",
    manufacturerLabel: "NVIDIA A100 80GB",
    price: 12000,
    batchNumber: "GPU-778",
    quantity: 2,
    vendor: "CloudHardware Inc",
    department: "Infrastructure",
    project: "ML Training Cluster",
    team: "ML Platform",
    priority: "critical",
    status: "approved",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    comments: [],
    history: [
      entry("Submitted", CURRENT_USER, undefined, "2026-10-03T14:00:00Z"),
      entry("Assigned to approver", "System", DEFAULT_APPROVER, "2026-10-03T14:00:05Z"),
      entry("Approved", DEFAULT_APPROVER, undefined, "2026-10-04T10:30:00Z"),
    ],
    createdAt: "2026-10-03T14:00:00Z",
    date: "2026-10-03",
  },
  {
    id: "REQ-003",
    itemDescription: "Design software licenses",
    manufacturerLabel: "Adobe Creative Cloud Team",
    price: 600,
    batchNumber: "N/A",
    quantity: 3,
    vendor: "Adobe",
    department: "Marketing & Procurement",
    project: "Brand Refresh",
    team: "Marketing",
    priority: "low",
    status: "rejected",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    rejectionReason: "Budget for software licenses is frozen this quarter.",
    comments: [],
    history: [
      entry("Submitted", CURRENT_USER, undefined, "2026-10-01T11:00:00Z"),
      entry("Assigned to approver", "System", DEFAULT_APPROVER, "2026-10-01T11:00:05Z"),
      entry("Rejected", DEFAULT_APPROVER, "Budget frozen", "2026-10-02T08:15:00Z"),
    ],
    createdAt: "2026-10-01T11:00:00Z",
    date: "2026-10-01",
  },
  {
    id: "REQ-004",
    itemDescription: "Network switches",
    manufacturerLabel: "Cisco Catalyst 9200",
    price: 2200,
    batchNumber: "NS-301",
    quantity: 2,
    vendor: "NetWorks Ltd",
    department: "Infrastructure",
    project: "Office Network Upgrade",
    team: "IT Ops",
    priority: "high",
    status: "queried",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    comments: [
      {
        id: "c1",
        author: DEFAULT_APPROVER,
        type: "query",
        message: "Is the batch number correct? Vendor quote shows a different one.",
        createdAt: "2026-10-07T08:15:00Z",
      },
    ],
    history: [
      entry("Submitted", CURRENT_USER, undefined, "2026-10-06T09:00:00Z"),
      entry("Assigned to approver", "System", DEFAULT_APPROVER, "2026-10-06T09:00:05Z"),
      entry("Queried", DEFAULT_APPROVER, "Batch number clarification", "2026-10-07T08:15:00Z"),
    ],
    createdAt: "2026-10-06T09:00:00Z",
    date: "2026-10-06",
  },
];

const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));

// Set to true to test the error messages
const SIMULATE_FAILURE = false;

async function maybeFail() {
  await delay();
  if (SIMULATE_FAILURE) throw new Error("Network error");
}

function find(id: string): ResourceRequest {
  const r = requests.find((x) => x.id === id);
  if (!r) throw new Error("Request not found");
  return r;
}

function save(updated: ResourceRequest): ResourceRequest {
  requests = requests.map((r) => (r.id === updated.id ? updated : r));
  return updated;
}

export async function getRequests(): Promise<ResourceRequest[]> {
  await maybeFail();
  return [...requests];
}

export async function createRequest(input: RequestInput): Promise<ResourceRequest> {
  await maybeFail();
  const created: ResourceRequest = {
    ...input,
    manufacturerLabel: input.manufacturerLabel ?? "TBD",
    price: input.price ?? 0,
    batchNumber: input.batchNumber ?? "N/A",
    priority: input.priority ?? "medium",
    id: `REQ-${String(nextNumber++).padStart(3, "0")}`,
    status: "pending",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    comments: [],
    history: [
      entry("Submitted", CURRENT_USER),
      entry("Assigned to approver", "System", DEFAULT_APPROVER),
    ],
    createdAt: new Date().toISOString(),
    date: input.date ?? new Date().toISOString().slice(0, 10),
  };
  requests = [created, ...requests];
  return created;
}

// Editing is only allowed when the request has been queried.
// Saving resubmits it for review.
export async function updateRequest(id: string, input: RequestInput): Promise<ResourceRequest> {
  await maybeFail();
  const existing = find(id);
  if (existing.status !== "queried") {
    throw new Error("Only queried requests can be edited");
  }
  return save({
    ...existing,
    ...input,
    status: "pending",
    history: [...existing.history, entry("Edited and resubmitted", CURRENT_USER)],
  });
}

// Team Lead replies to a manager's query
export async function respondToQuery(id: string, message: string): Promise<ResourceRequest> {
  await maybeFail();
  const existing = find(id);
  if (existing.status !== "queried") {
    throw new Error("Can only respond to a queried request");
  }
  return save({
    ...existing,
    comments: [
      ...existing.comments,
      {
        id: crypto.randomUUID(),
        author: CURRENT_USER,
        type: "response",
        message,
        createdAt: new Date().toISOString(),
      },
    ],
    history: [...existing.history, entry("Responded to query", CURRENT_USER)],
  });
}

export async function cancelRequest(id: string): Promise<ResourceRequest> {
  await maybeFail();
  const existing = find(id);
  if (existing.status !== "pending" && existing.status !== "queried") {
    throw new Error("Only pending or queried requests can be cancelled");
  }
  return save({
    ...existing,
    status: "cancelled",
    history: [...existing.history, entry("Cancelled", CURRENT_USER)],
  });
}
