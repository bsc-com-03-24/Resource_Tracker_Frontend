export type Role = "team_lead" | "line_manager" | "department_manager" | "managing_director";

export const ROLE_LABELS: Record<Role, string> = {
  team_lead: "Team Lead",
  line_manager: "Line Manager",
  department_manager: "Department Manager",
  managing_director: "Managing Director",
};

export type NavItem = {
  label: string;
  path: string;
  end?: boolean;
  hidden?: boolean;
};

export const NAV: Record<Role, NavItem[]> = {
  team_lead: [
    { label: "Overview", path: "dashboard/team-lead", end: true },
    { label: "Requests", path: "requests" },
    { label: "Inventory", path: "inventory" },
    { label: "Audit Trail", path: "audit-trail" },
  ],
  line_manager: [
    { label: "Overview", path: "dashboard/line-manager", end: true },
    { label: "Requests", path: "requests" },
    { label: "Inventory", path: "inventory" },
    { label: "Audit Trail", path: "audit-trail" },
  ],
  department_manager: [
    { label: "Overview", path: "dashboard/department", end: true },
    { label: "Requests", path: "requests" },
    { label: "Inventory", path: "inventory" },
    { label: "Audit Trail", path: "audit-trail" },
  ],
  managing_director: [
    { label: "Overview", path: "dashboard/executive", end: true },
    { label: "Requests", path: "requests" },
    { label: "Inventory", path: "inventory" },
    { label: "Audit Trail", path: "audit-trail" },
    { label: "Users", path: "users/register" },
  ],
};

export function isRole(value: string | undefined): value is Role {
  return !!value && value in ROLE_LABELS;
}
