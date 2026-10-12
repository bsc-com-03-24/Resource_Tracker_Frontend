import { departments, inventory, notifications, requests, teams, users } from "./mock-data";
import type { DashboardSummary, InventoryItem, Notification, ResourceRequest, Team, User } from "./types";

const MOCK_DELAY_MS = 350;

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), MOCK_DELAY_MS));
}

/** Mock login accepts any known email; the password is intentionally not validated. */
export async function login(email: string, _password: string): Promise<User> {
  const user = users.find((candidate) => candidate.email.toLowerCase() === email.toLowerCase());
  if (!user) throw new Error("No mock account exists for that email address.");
  return delay({ ...user });
}

export async function getRequests(): Promise<ResourceRequest[]> {
  return delay(requests.map((request) => ({ ...request })));
}

export async function getTeams(): Promise<Team[]> {
  return delay(teams.map((team) => ({ ...team, memberIds: [...team.memberIds] })));
}

export async function getNotifications(userId?: string): Promise<Notification[]> {
  const result = userId ? notifications.filter((notification) => notification.userId === userId) : notifications;
  return delay(result.map((notification) => ({ ...notification })));
}

export async function getInventory(): Promise<InventoryItem[]> {
  return delay(inventory.map((item) => ({ ...item })));
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const requestsByStatus: DashboardSummary["requestsByStatus"] = {
    pending: 0, approved: 0, rejected: 0, fulfilled: 0, cancelled: 0,
  };
  for (const request of requests) requestsByStatus[request.status] += 1;

  return delay({
    totalRequests: requests.length,
    pendingRequests: requestsByStatus.pending,
    approvedRequests: requestsByStatus.approved,
    fulfilledRequests: requestsByStatus.fulfilled,
    rejectedRequests: requestsByStatus.rejected,
    requestsByStatus,
    requestsByDepartment: departments.map((department) => ({
      departmentId: department.id,
      departmentName: department.name,
      count: requests.filter((request) => request.departmentId === department.id).length,
    })),
    inventoryItemCount: inventory.length,
    lowStockItemCount: inventory.filter((item) => item.quantityAvailable <= 5).length,
  });
}
