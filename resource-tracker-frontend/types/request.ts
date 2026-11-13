export type RequestStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "queried"
  | "waitlisted"
  | "cancelled"
  | "fulfilled";

export const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Pending",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  queried: "Queried",
  waitlisted: "Waitlisted",
  cancelled: "Cancelled",
  fulfilled: "Fulfilled",
};

// What a Team Lead may do with their own request
export const EDITABLE_STATUSES: RequestStatus[] = ["pending", "queried", "rejected"];
export const CANCELLABLE_STATUSES: RequestStatus[] = ["pending", "queried"];

// Priority is assigned by the Department Manager during review
export type Priority = "low" | "medium" | "high" | "critical";
export const PRIORITIES: Priority[] = ["low", "medium", "high", "critical"];

// Department names as used by Inventory
export const DEPARTMENTS = [
  "Engineering",
  "Infrastructure",
  "Operations",
  "Administration",
  "Marketing",
] as const;

// Not stored in the database: fixed choices
export const JUSTIFICATIONS = ["New project", "Replacement", "Upgrade", "Expansion", "Other"] as const;
export type Justification = (typeof JUSTIFICATIONS)[number];

export const FULFILMENT_PREFERENCES = ["Internal request", "External request"] as const;
export type FulfilmentPreference = (typeof FULFILMENT_PREFERENCES)[number];
export type ResourceSource = "internal" | "external";

export interface RequestPayload {
  teamId: number;
  projectId: number;
  vendorId: number | null;
  justification: Justification | string;
  requiredDate: string;
  lineItems: Array<{
    resourceId: number;
    quantity: number;
    requestedDurationDays?: number;
    description?: string;
    manufacturer?: string;
    unitPrice?: number;
    category?: string;
    batchNumber?: string | null;
    unitOfMeasure?: string;
    fulfillmentPreference?: string;
  }>;
}

export type ResourceSource = "internal" | "external";

export interface RequestPayload {
  teamId: number;
  projectId: number;
  vendorId: number | null;
  justification: string;
  requiredDate: string;
  lineItems: Array<{
    resourceId: number | null;
    description?: string;
    manufacturer?: string;
    unitPrice?: number;
    quantity: number;
    category?: string;
    batchNumber?: string | null;
    unitOfMeasure?: string;
    fulfillmentPreference: "INTERNAL" | "EXTERNAL";
  }>;
}

export interface RequestComment {
  id: string;
  author: string;
  type: "query" | "response";
  message: string;
  createdAt: string;
}

export interface HistoryEntry {
  id: string;
  action: string;
  by: string;
  note?: string;
  at: string;
}

// Created when a request is approved: the resource goes to the requesting team
export interface ResourceAssignment {
  team: string;
  department: string;
  quantity: number;
  assignedBy: string;
  assignedAt: string;
}

export type ReturnCondition = "good" | "fair" | "damaged";

// Resource return workflow: Team Lead submits, Department Manager confirms
export interface ResourceReturn {
  quantityReturned: number;
  condition: ReturnCondition;
  remarks?: string;
  returnedBy: string;
  returnedAt: string;
  confirmedBy?: string;
  confirmedAt?: string;
}

export interface ReturnInput {
  quantityReturned: number;
  condition: ReturnCondition;
  remarks?: string;
}

// An internal request: for stock that already exists in Inventory
export interface ResourceRequest {
  id: string; // e.g. REQ-001
  itemDescription: string; // the resource name, shown as the request title
  description: string; // free text written by the Team Lead
  justification: Justification;
  quantity: number;
  resourceId: string;
  resourceSource: ResourceSource;
  payload?: RequestPayload;
  unitPrice?: number;
  category?: string;
  batchNumber?: string | null;
  unitOfMeasure?: string;
  manufacturer: string;
  vendorId: string;
  vendor: string;
  projectId: string;
  project: string;
  teamId: string;
  team: string;
  department: string;
  fulfilmentPreference: FulfilmentPreference;
  requiredDate: string;
  date: string; // request date, YYYY-MM-DD
  priority?: Priority; // not set until a Department Manager assigns it
  status: RequestStatus;
  requester: string;
  assignedApprover: string;
  rejectionReason?: string;
  comments: RequestComment[];
  history: HistoryEntry[];
  assignment?: ResourceAssignment;
  resourceReturn?: ResourceReturn;
  createdAt: string;
}

// Fields the Team Lead fills in on the form
export type RequestInput = Pick<
  ResourceRequest,
  | "itemDescription"
  | "description"
  | "justification"
  | "quantity"
  | "resourceId"
  | "resourceSource"
  | "payload"
  | "unitPrice"
  | "category"
  | "batchNumber"
  | "unitOfMeasure"
  | "manufacturer"
  | "vendorId"
  | "vendor"
  | "projectId"
  | "project"
  | "teamId"
  | "team"
  | "department"
  | "fulfilmentPreference"
  | "requiredDate"
>;
