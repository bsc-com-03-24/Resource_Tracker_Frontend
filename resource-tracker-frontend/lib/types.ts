export type Role = "team_lead" | "line_manager" | "department_manager" | "directing_manager";

export type RequestStatus = "pending" | "approved" | "rejected" | "fulfilled" | "cancelled";
export type Priority = "low" | "medium" | "high" | "urgent";


export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  teamId: string;
  departmentId: string;
  title: string;
  avatarUrl?: string;
}
export type LoginResult =
    | { ok: true; user: User }
    | { ok: false; message: string };


export interface Team {
  id: string;
  name: string;
  departmentId: string;
  leadId: string;
  memberIds: string[];
}

export async function login(
    username: string,
    password: string
): Promise<LoginResult> {
    try {
        const res = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ username, password }),
        });

export interface Department {
  id: string;
  name: string;
  managerId: string;
  teamIds: string[];
}

export interface ResourceRequest {
  id: string;
  title: string;
  description: string;
  requestedById: string;
  teamId: string;
  departmentId: string;
  resourceType: string;
  quantity: number;
  priority: Priority;
  status: RequestStatus;
  createdAt: string;
  neededBy: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  requestId?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  description: string;
  quantityAvailable: number;
  quantityAllocated: number;
  unit: string;
  departmentId: string;
  location: string;
  updatedAt: string;
}

export interface DashboardSummary {
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  fulfilledRequests: number;
  rejectedRequests: number;
  requestsByStatus: Record<RequestStatus, number>;
  requestsByDepartment: Array<{ departmentId: string; departmentName: string; count: number }>;
  inventoryItemCount: number;
  lowStockItemCount: number;
}

export interface AuditLog{
  id: string;
  userId: string;
  action: string;
  requestId?: string;
  timestamp: string;
  details?: string;
}