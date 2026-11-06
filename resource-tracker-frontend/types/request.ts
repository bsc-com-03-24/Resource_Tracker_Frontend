export type RequestStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "queried"
  | "cancelled"
  | "fulfilled";

export const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Pending",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  queried: "Queried",
  cancelled: "Cancelled",
  fulfilled: "Fulfilled",
};

// What a Team Lead may do with their own request
export const EDITABLE_STATUSES: RequestStatus[] = ["pending", "queried", "rejected"];
export const CANCELLABLE_STATUSES: RequestStatus[] = ["pending", "queried"];

// Priority is assigned by the Department Manager during review
export type Priority = "low" | "medium" | "high" | "critical";
export const PRIORITIES: Priority[] = ["low", "medium", "high", "critical"];

export const DEPARTMENTS = [
  "Marketing & Procurement",
  "Infrastructure",
  "Engineering",
] as const;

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

export interface ResourceRequest {
  id: string; // e.g. REQ-001
  itemDescription: string;
  quantity: number;
  vendor: string;
  department: string;
  project: string;
  team: string;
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
  "itemDescription" | "vendor" | "quantity" | "department" | "project" | "team" | "date"
>;
