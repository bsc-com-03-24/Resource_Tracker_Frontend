
import { type ReactNode } from "react";

type Role =
  | "team_lead"
  | "line_manager"
  | "department_manager"
  | "managing_director";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon:
    | "home"
    | "requests"
    | "history"
    | "resources"
    | "activity"
    | "team"
    | "settings"
    | "profile";
  badge?: number;
}

interface DashboardShellProps {
  role: Role;
  userName: string;
  context: string;
  navigation: DashboardNavItem[];
  children: ReactNode;
}

export function DashboardShell({
  children,
}: DashboardShellProps) {
  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {children}
    </main>
  );
}
