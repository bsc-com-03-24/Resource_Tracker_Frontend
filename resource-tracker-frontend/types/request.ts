export type RequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "queried"
  | "cancelled"
  | "fulfilled";

export type Priority = "low" | "medium" | "high" | "critical";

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

export interface ResourceRequest {
  id: string; // e.g. REQ-001
  itemDescription: string;
  manufacturerLabel: string;
  price: number; // unit price
  batchNumber: string;
  quantity: number;
  vendor: string;
  department: string;
  project: string;
  team: string;
  priority: Priority;
  status: RequestStatus;
  requester: string;
  assignedApprover: string;
  rejectionReason?: string;
  comments: RequestComment[];
  history: HistoryEntry[];
  createdAt: string;
  date: string;
}

// Fields the Team Lead fills in on the form.
export type RequestInput = Partial<Pick<
  ResourceRequest,
  "manufacturerLabel" | "price" | "batchNumber" | "priority"
>> & Pick<
  ResourceRequest,
  | "itemDescription"
  | "quantity"
  | "vendor"
  | "department"
  | "project"
  | "team"
  | "date"
>;
