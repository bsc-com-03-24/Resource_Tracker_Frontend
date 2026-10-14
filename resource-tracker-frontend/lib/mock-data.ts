import type {
  Department,
  InventoryItem,
  Notification,
  ResourceRequest,
  Team,
  User,
  AuditLog,
} from "./types";

export const departments: Department[] = [
  { id: "dept-operations", name: "Operations", managerId: "user-3", teamIds: ["team-facilities", "team-logistics"] },
  { id: "dept-technology", name: "Technology", managerId: "user-4", teamIds: ["team-platform", "team-support"] },
  { id: "dept-community", name: "Community Services", managerId: "user-5", teamIds: ["team-outreach", "team-clinics"] },
];

export const users: User[] = [
  { id: "user-1", name: "Tadala Banda", email: "tadala@example.com", role: "team_lead", teamId: "team-facilities", departmentId: "dept-operations", title: "Facilities Team Lead" },
  { id: "user-2", name: "Chisomo Phiri", email: "chisomo@example.com", role: "line_manager", teamId: "team-platform", departmentId: "dept-technology", title: "Engineering Line Manager" },
  { id: "user-3", name: "Mphatso Mbewe", email: "mphatso@example.com", role: "department_manager", teamId: "team-facilities", departmentId: "dept-operations", title: "Operations Manager" },
  { id: "user-4", name: "Lina Zulu", email: "lina@example.com", role: "department_manager", teamId: "team-platform", departmentId: "dept-technology", title: "Technology Manager" },
  { id: "user-5", name: "Grace Chirwa", email: "grace@example.com", role: "department_manager", teamId: "team-outreach", departmentId: "dept-community", title: "Community Services Manager" },
  { id: "user-6", name: "Peter Nkhoma", email: "peter@example.com", role: "managing_director", teamId: "team-logistics", departmentId: "dept-operations", title: "Director of Resources" },
  { id: "user-7", name: "Aisha Kayira", email: "aisha@example.com", role: "team_lead", teamId: "team-platform", departmentId: "dept-technology", title: "Platform Team Lead" },
  { id: "user-8", name: "David Jere", email: "david@example.com", role: "team_lead", teamId: "team-outreach", departmentId: "dept-community", title: "Outreach Team Lead" },
];

export const teams: Team[] = [
  { id: "team-facilities", name: "Facilities", departmentId: "dept-operations", leadId: "user-1", memberIds: ["user-1", "user-3"] },
  { id: "team-logistics", name: "Logistics", departmentId: "dept-operations", leadId: "user-6", memberIds: ["user-6"] },
  { id: "team-platform", name: "Platform", departmentId: "dept-technology", leadId: "user-7", memberIds: ["user-2", "user-4", "user-7"] },
  { id: "team-support", name: "IT Support", departmentId: "dept-technology", leadId: "user-2", memberIds: ["user-2"] },
  { id: "team-outreach", name: "Outreach", departmentId: "dept-community", leadId: "user-8", memberIds: ["user-5", "user-8"] },
  { id: "team-clinics", name: "Clinic Services", departmentId: "dept-community", leadId: "user-5", memberIds: ["user-5"] },
];

const requestRows: Array<[string, string, string, string, number, string, string, string]> = [
  ["Laptop refresh", "user-7", "team-platform", "Computers", 4, "high", "approved", "2026-10-15"],
  ["First aid kits", "user-1", "team-facilities", "Safety", 12, "urgent", "pending", "2026-10-12"],
  ["Outreach tablets", "user-8", "team-outreach", "Computers", 6, "high", "pending", "2026-10-19"],
  ["Printer toner", "user-2", "team-support", "Office supplies", 8, "medium", "fulfilled", "2026-10-10"],
  ["Generator servicing", "user-6", "team-logistics", "Maintenance", 2, "high", "approved", "2026-10-21"],
  ["Clinic chairs", "user-5", "team-clinics", "Furniture", 20, "medium", "rejected", "2026-10-22"],
  ["Network switches", "user-7", "team-platform", "Networking", 3, "urgent", "pending", "2026-10-14"],
  ["Cleaning supplies", "user-1", "team-facilities", "Facilities", 15, "low", "fulfilled", "2026-10-11"],
  ["Projector", "user-8", "team-outreach", "AV equipment", 1, "medium", "approved", "2026-10-25"],
  ["Fuel allocation", "user-6", "team-logistics", "Transport", 200, "high", "pending", "2026-10-13"],
  ["Ergonomic keyboards", "user-2", "team-support", "Computers", 10, "low", "cancelled", "2026-10-18"],
  ["Water tanks", "user-5", "team-clinics", "Facilities", 2, "urgent", "approved", "2026-10-16"],
  ["Field backpacks", "user-8", "team-outreach", "Field equipment", 14, "medium", "pending", "2026-10-24"],
  ["Desk lamps", "user-1", "team-facilities", "Furniture", 9, "low", "rejected", "2026-10-27"],
  ["Backup storage", "user-7", "team-platform", "Networking", 2, "high", "fulfilled", "2026-10-17"],
  ["Clinic gloves", "user-5", "team-clinics", "Medical supplies", 50, "urgent", "pending", "2026-10-10"],
  ["Safety vests", "user-6", "team-logistics", "Safety", 18, "medium", "approved", "2026-10-20"],
];

export const requests: ResourceRequest[] = requestRows.map(([title, requestedById, teamId, resourceType, quantity, priority, status, neededBy], index) => {
  const team = teams.find((item) => item.id === teamId)!;
  const day = String(1 + (index % 8)).padStart(2, "0");
  const createdAt = `2026-10-${day}T09:00:00.000Z`;
  return {
    id: `request-${String(index + 1).padStart(3, "0")}`,
    title,
    description: `Request for ${quantity} ${resourceType.toLowerCase()} item(s) for ${team.name}.`,
    requestedById,
    teamId,
    departmentId: team.departmentId,
    resourceType,
    quantity,
    priority: priority as ResourceRequest["priority"],
    status: status as ResourceRequest["status"],
    createdAt,
    neededBy: `${neededBy}T17:00:00.000Z`,
    updatedAt: createdAt,
  };
});

export const notifications: Notification[] = [
  { id: "notification-1", userId: "user-1", title: "Request approved", message: "Cleaning supplies was fulfilled.", createdAt: "2026-10-08T10:30:00.000Z", read: false, requestId: "request-008" },
  { id: "notification-2", userId: "user-7", title: "Action needed", message: "Network switches is awaiting review.", createdAt: "2026-10-08T08:15:00.000Z", read: false, requestId: "request-007" },
  { id: "notification-3", userId: "user-8", title: "Request update", message: "Projector has been approved.", createdAt: "2026-10-07T14:00:00.000Z", read: true, requestId: "request-009" },
  { id: "notification-4", userId: "user-6", title: "Low stock alert", message: "First aid kits are running low.", createdAt: "2026-10-07T09:45:00.000Z", read: true },
];

export const inventory: InventoryItem[] = [
  { id: "item-001", name: "First aid kit", category: "Safety", description: "Standard workplace first aid kit", quantityAvailable: 8, quantityAllocated: 12, unit: "kit", departmentId: "dept-operations", location: "Central Store", updatedAt: "2026-10-08T08:00:00.000Z" },
  { id: "item-002", name: "Laptop", category: "Computers", description: "Business laptop, 16 GB RAM", quantityAvailable: 24, quantityAllocated: 16, unit: "unit", departmentId: "dept-technology", location: "IT Store", updatedAt: "2026-10-06T12:00:00.000Z" },
  { id: "item-003", name: "Printer toner", category: "Office supplies", description: "Black toner cartridge", quantityAvailable: 5, quantityAllocated: 3, unit: "cartridge", departmentId: "dept-operations", location: "Central Store", updatedAt: "2026-10-05T11:00:00.000Z" },
  { id: "item-004", name: "Field backpack", category: "Field equipment", description: "Weather resistant field backpack", quantityAvailable: 17, quantityAllocated: 4, unit: "unit", departmentId: "dept-community", location: "Community Depot", updatedAt: "2026-10-04T15:00:00.000Z" },
  { id: "item-005", name: "Safety vest", category: "Safety", description: "High visibility vest", quantityAvailable: 3, quantityAllocated: 18, unit: "unit", departmentId: "dept-operations", location: "Central Store", updatedAt: "2026-10-08T08:00:00.000Z" },
];

export const auditTrail: AuditLog[] = [
  { id: "audit-001", userId: "user-7", action: "Request created",   requestId: "request-001", timestamp: "2026-10-01T09:00:00.000Z", details: "Laptop refresh × 4" },
  { id: "audit-002", userId: "user-2", action: "Priority changed",  requestId: "request-001", timestamp: "2026-10-01T10:20:00.000Z", details: "Not set → High" },
  { id: "audit-003", userId: "user-2", action: "Request approved",  requestId: "request-001", timestamp: "2026-10-01T11:00:00.000Z" },
  { id: "audit-004", userId: "user-5", action: "Request created",   requestId: "request-006", timestamp: "2026-10-06T09:00:00.000Z", details: "Clinic chairs × 20" },
  { id: "audit-005", userId: "user-2", action: "Request rejected",  requestId: "request-006", timestamp: "2026-10-07T11:00:00.000Z", details: "Budget already allocated" },
  { id: "audit-006", userId: "user-1", action: "Request cancelled", requestId: "request-011", timestamp: "2026-10-04T14:00:00.000Z" },
  { id: "audit-007", userId: "user-1", action: "Login",                                        timestamp: "2026-10-08T08:45:00.000Z" },
  { id: "audit-008", userId: "user-2", action: "Request fulfilled", requestId: "request-004", timestamp: "2026-10-08T15:00:00.000Z" },
  { id: "audit-009", userId: "user-2", action: "Feedback added",    requestId: "request-006", timestamp: "2026-10-07T11:01:00.000Z", details: "Budget already allocated for this quarter." },

];

