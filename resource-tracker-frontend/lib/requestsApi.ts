import {
  CANCELLABLE_STATUSES,
  EDITABLE_STATUSES,
  HistoryEntry,
  Priority,
  RequestInput,
  ResourceRequest,
  ReturnInput,
} from "@/types/request";

const CURRENT_USER = "Team Lead (You)";
const DEFAULT_APPROVER = "Department Manager";
// Mock only: the real server must check the caller's role before allowing these actions
const REVIEWER = DEFAULT_APPROVER;

function entry(action: string, by: string, note?: string, at?: string): HistoryEntry {
  return {
    id: crypto.randomUUID(),
    action,
    by,
    note,
    at: at ?? new Date().toISOString(),
  };
}

const SEED: ResourceRequest[] = [
  {
    id: "REQ-001",
    itemDescription: "27 inch monitor",
    description: "Monitors for the new data engineers on the pipeline team.",
    justification: "Expansion",
    quantity: 4,
    resourceId: "r3",
    resourceSource: "internal",
    manufacturer: "HP",
    vendorId: "ven-005",
    vendor: "Computer Mart Ltd",
    projectId: "prj-001",
    project: "Data Pipeline",
    teamId: "team-platform",
    team: "Platform",
    department: "Engineering",
    fulfilmentPreference: "Deliver to team",
    requiredDate: "2026-11-20",
    date: "2026-10-05",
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
  },
  {
    id: "REQ-002",
    itemDescription: "Network switch, 24-port",
    description: "Replacement switch for the second floor network closet.",
    justification: "Replacement",
    quantity: 2,
    resourceId: "r4",
    resourceSource: "internal",
    manufacturer: "TP-Link",
    vendorId: "ven-003",
    vendor: "NetWorks Ltd",
    projectId: "prj-003",
    project: "Office Network Upgrade",
    teamId: "team-support",
    team: "IT Support",
    department: "Infrastructure",
    fulfilmentPreference: "Collect from store",
    requiredDate: "2026-10-10",
    date: "2026-10-03",
    priority: "critical",
    status: "approved",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    assignment: {
      team: "IT Support",
      department: "Infrastructure",
      quantity: 2,
      assignedBy: DEFAULT_APPROVER,
      assignedAt: "2026-10-04T10:30:05Z",
    },
    comments: [],
    history: [
      entry("Submitted", CURRENT_USER, undefined, "2026-10-03T14:00:00Z"),
      entry("Assigned to approver", "System", DEFAULT_APPROVER, "2026-10-03T14:00:05Z"),
      entry("Review started", DEFAULT_APPROVER, undefined, "2026-10-04T09:00:00Z"),
      entry("Approved", DEFAULT_APPROVER, undefined, "2026-10-04T10:30:00Z"),
      entry("Resource assigned", "System", "2 x Network switch, 24-port assigned to IT Support", "2026-10-04T10:30:05Z"),
    ],
    createdAt: "2026-10-03T14:00:00Z",
  },
  {
    id: "REQ-003",
    itemDescription: "Projector",
    description: "Projector for client presentations during the brand refresh.",
    justification: "New project",
    quantity: 3,
    resourceId: "r7",
    resourceSource: "internal",
    manufacturer: "Epson",
    vendorId: "ven-004",
    vendor: "OfficeWorld",
    projectId: "prj-005",
    project: "Brand Refresh",
    teamId: "team-outreach",
    team: "Outreach",
    department: "Marketing",
    fulfilmentPreference: "Deliver to team",
    requiredDate: "2026-10-15",
    date: "2026-10-01",
    priority: "low",
    status: "rejected",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    rejectionReason: "Budget for new equipment is frozen this quarter.",
    comments: [],
    history: [
      entry("Submitted", CURRENT_USER, undefined, "2026-10-01T11:00:00Z"),
      entry("Assigned to approver", "System", DEFAULT_APPROVER, "2026-10-01T11:00:05Z"),
      entry("Review started", DEFAULT_APPROVER, undefined, "2026-10-02T08:00:00Z"),
      entry("Rejected", DEFAULT_APPROVER, "Budget for new equipment is frozen this quarter.", "2026-10-02T08:15:00Z"),
    ],
    createdAt: "2026-10-01T11:00:00Z",
  },
  {
    id: "REQ-004",
    itemDescription: "Cat6 network cable, 305 m",
    description: "Cabling for the new racks in the server room.",
    justification: "New project",
    quantity: 2,
    resourceId: "r2",
    resourceSource: "internal",
    manufacturer: "Belden",
    vendorId: "ven-003",
    vendor: "NetWorks Ltd",
    projectId: "prj-004",
    project: "Server Room Refresh",
    teamId: "team-support",
    team: "IT Support",
    department: "Infrastructure",
    fulfilmentPreference: "Collect from store",
    requiredDate: "2026-11-05",
    date: "2026-10-06",
    priority: "high",
    status: "queried",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    comments: [
      {
        id: "c1",
        author: DEFAULT_APPROVER,
        type: "query",
        message: "Can you confirm how much cable the server room needs? Stock is limited.",
        createdAt: "2026-10-07T08:15:00Z",
      },
    ],
    history: [
      entry("Submitted", CURRENT_USER, undefined, "2026-10-06T09:00:00Z"),
      entry("Assigned to approver", "System", DEFAULT_APPROVER, "2026-10-06T09:00:05Z"),
      entry("Queried", DEFAULT_APPROVER, "Quantity clarification", "2026-10-07T08:15:00Z"),
    ],
    createdAt: "2026-10-06T09:00:00Z",
  },
  {
    id: "REQ-005",
    itemDescription: "Pop-up banner stand",
    description: "Banner stands for the office refresh launch event.",
    justification: "New project",
    quantity: 6,
    resourceId: "r12",
    resourceSource: "internal",
    manufacturer: "Expolinc",
    vendorId: "ven-004",
    vendor: "OfficeWorld",
    projectId: "prj-006",
    project: "Office Refresh",
    teamId: "team-outreach",
    team: "Outreach",
    department: "Marketing",
    fulfilmentPreference: "Deliver to team",
    requiredDate: "2026-11-12",
    date: "2026-10-08",
    status: "under_review",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    comments: [],
    history: [
      entry("Submitted", CURRENT_USER, undefined, "2026-10-08T09:00:00Z"),
      entry("Assigned to approver", "System", DEFAULT_APPROVER, "2026-10-08T09:00:05Z"),
      entry("Review started", DEFAULT_APPROVER, undefined, "2026-10-08T13:00:00Z"),
    ],
    createdAt: "2026-10-08T09:00:00Z",
  },
];

let requests: ResourceRequest[] = SEED;

// Mock persistence so changes survive a page reload (browser only).
// To reset the demo data, clear this key in the browser's local storage.
const STORAGE_KEY = "resource-tracker-requests-v3";
let hydrated = false;

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as ResourceRequest[];
      requests = saved.map((request) => ({
        ...request,
        resourceSource: request.resourceSource ?? (request.resourceId ? "internal" : "external"),
      }));
    }
  } catch {
    // ignore unreadable storage and keep the seed data
  }
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  } catch {
    // storage full or blocked: changes just won't survive a reload
  }
}

function nextId(): string {
  const max = requests.reduce((m, r) => Math.max(m, Number(r.id.replace("REQ-", "")) || 0), 0);
  return `REQ-${String(max + 1).padStart(3, "0")}`;
}

const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));

// Set to true to test the error messages
const SIMULATE_FAILURE = false;

async function maybeFail() {
  await delay();
  if (SIMULATE_FAILURE) throw new Error("Network error");
}

function find(id: string): ResourceRequest {
  hydrate();
  const r = requests.find((x) => x.id === id);
  if (!r) throw new Error("Request not found");
  return r;
}

function save(updated: ResourceRequest): ResourceRequest {
  requests = requests.map((r) => (r.id === updated.id ? updated : r));
  persist();
  return updated;
}

// ---------- Reading ----------

export async function getRequests(): Promise<ResourceRequest[]> {
  await maybeFail();
  hydrate();
  return [...requests];
}

export async function getRequest(id: string): Promise<ResourceRequest | null> {
  await maybeFail();
  hydrate();
  return requests.find((r) => r.id === id) ?? null;
}

// ---------- Team Lead ----------

export async function createRequest(input: RequestInput): Promise<ResourceRequest> {
  await maybeFail();
  hydrate();
  const created: ResourceRequest = {
    ...input,
    id: nextId(),
    date: new Date().toLocaleDateString("en-CA"),
    status: "pending",
    requester: CURRENT_USER,
    assignedApprover: DEFAULT_APPROVER,
    comments: [],
    history: [
      entry("Submitted", CURRENT_USER),
      entry("Assigned to approver", "System", DEFAULT_APPROVER),
    ],
    createdAt: new Date().toISOString(),
  };
  requests = [created, ...requests];
  persist();
  return created;
}

// Editable while pending, queried or rejected. Saving resubmits it for review.
export async function updateRequest(id: string, input: RequestInput): Promise<ResourceRequest> {
  await maybeFail();
  const existing = find(id);
  if (!EDITABLE_STATUSES.includes(existing.status)) {
    throw new Error("This request can no longer be edited");
  }
  return save({
    ...existing,
    ...input,
    status: "pending",
    priority: undefined, // the reviewer assigns it again
    rejectionReason: undefined,
    history: [...existing.history, entry("Edited and resubmitted", CURRENT_USER)],
  });
}

// Team Lead replies to a reviewer's query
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
  if (!CANCELLABLE_STATUSES.includes(existing.status)) {
    throw new Error("Only pending or queried requests can be cancelled");
  }
  return save({
    ...existing,
    status: "cancelled",
    history: [...existing.history, entry("Cancelled", CURRENT_USER)],
  });
}

// ---------- Department Manager: approval workflow ----------
// pending -> under_review -> approved | rejected | queried

export async function startReview(id: string): Promise<ResourceRequest> {
  await maybeFail();
  const existing = find(id);
  if (existing.status !== "pending") {
    throw new Error("Only pending requests can be reviewed");
  }
  return save({
    ...existing,
    status: "under_review",
    history: [...existing.history, entry("Review started", REVIEWER)],
  });
}

export async function setPriority(id: string, priority: Priority): Promise<ResourceRequest> {
  await maybeFail();
  const existing = find(id);
  if (existing.status !== "under_review") {
    throw new Error("Priority can only be set while a request is under review");
  }
  return save({
    ...existing,
    priority,
    history: [...existing.history, entry("Priority set", REVIEWER, `Priority: ${priority}`)],
  });
}

export async function approveRequest(id: string, note?: string): Promise<ResourceRequest> {
  await maybeFail();
  const existing = find(id);
  if (existing.status !== "under_review") {
    throw new Error("Start the review before approving");
  }
  if (!existing.priority) {
    throw new Error("Assign a priority before approving");
  }
  return save({
    ...existing,
    status: "approved",
    assignment: {
      team: existing.team,
      department: existing.department,
      quantity: existing.quantity,
      assignedBy: REVIEWER,
      assignedAt: new Date().toISOString(),
    },
    history: [
      ...existing.history,
      entry("Approved", REVIEWER, note?.trim() || undefined),
      entry("Resource assigned", "System", `${existing.quantity} x ${existing.itemDescription} assigned to ${existing.team}`),
    ],
  });
}

// A reason is required when rejecting
export async function rejectRequest(id: string, reason: string): Promise<ResourceRequest> {
  await maybeFail();
  const trimmed = reason.trim();
  if (trimmed.length < 3) {
    throw new Error("A reason is required to reject a request");
  }
  const existing = find(id);
  if (existing.status !== "under_review") {
    throw new Error("Start the review before rejecting");
  }
  return save({
    ...existing,
    status: "rejected",
    rejectionReason: trimmed,
    history: [...existing.history, entry("Rejected", REVIEWER, trimmed)],
  });
}

export async function queryRequest(id: string, message: string): Promise<ResourceRequest> {
  await maybeFail();
  const trimmed = message.trim();
  if (trimmed.length < 3) {
    throw new Error("Please type your question");
  }
  const existing = find(id);
  if (existing.status !== "under_review") {
    throw new Error("Start the review before sending a query");
  }
  return save({
    ...existing,
    status: "queried",
    comments: [
      ...existing.comments,
      {
        id: crypto.randomUUID(),
        author: REVIEWER,
        type: "query",
        message: trimmed,
        createdAt: new Date().toISOString(),
      },
    ],
    history: [...existing.history, entry("Queried", REVIEWER, trimmed)],
  });
}

// ---------- Resource return workflow ----------

// Team Lead returns an approved resource
export async function returnResource(id: string, input: ReturnInput): Promise<ResourceRequest> {
  await maybeFail();
  const existing = find(id);
  if (existing.status !== "approved") {
    throw new Error("Only approved requests can be returned");
  }
  if (existing.resourceReturn) {
    throw new Error("A return was already submitted for this request");
  }
  const n = input.quantityReturned;
  if (!Number.isInteger(n) || n < 1 || n > existing.quantity) {
    throw new Error(`Quantity returned must be between 1 and ${existing.quantity}`);
  }
  return save({
    ...existing,
    resourceReturn: {
      quantityReturned: n,
      condition: input.condition,
      remarks: input.remarks?.trim() || undefined,
      returnedBy: CURRENT_USER,
      returnedAt: new Date().toISOString(),
    },
    history: [
      ...existing.history,
      entry("Return submitted", CURRENT_USER, `${n} returned, condition: ${input.condition}`),
    ],
  });
}

// Department Manager confirms they received the returned resource
export async function confirmReturn(id: string): Promise<ResourceRequest> {
  await maybeFail();
  const existing = find(id);
  if (!existing.resourceReturn || existing.resourceReturn.confirmedAt) {
    throw new Error("There is no return waiting for confirmation");
  }
  return save({
    ...existing,
    resourceReturn: {
      ...existing.resourceReturn,
      confirmedBy: REVIEWER,
      confirmedAt: new Date().toISOString(),
    },
    history: [...existing.history, entry("Return confirmed", REVIEWER)],
  });
}
