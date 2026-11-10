"use client";

import Link from "next/link";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { DashboardShell } from "../_components/DashboardShell";
import { MetricCard, PageHeading, Panel } from "../_components/DashboardUI";

const summaryLabels = [
  "Total teams",
  "Team members",
  "Total requests",
  "Pending requests",
  "Approved requests",
  "Rejected requests",
];

export default function DepartmentDashboard() {
  const { user } = useCurrentUser();
  const department = user?.department;

  return (
    <DashboardShell
      role="department_manager"
      userName={user?.name ?? ""}
      context={department ?? "Department"}
      navigation={[
        { label: "Profile", href: "/profile", icon: "profile" },
        { label: "Dashboard", href: "#overview", icon: "home" },
        { label: "Requests", href: "/requests", icon: "requests" },
        { label: "Inventory", href: "/inventory", icon: "resources" },
        { label: "Notifications", href: "/Notifications", icon: "activity" },
        { label: "Settings", href: "/settings", icon: "settings" },
      ]}
    >
      <div id="overview" className="space-y-5">
        <PageHeading
          title={department ? `${department} Department` : "Department Overview"}
          description="Department summaries will appear here when live dashboard data is available."
          action={
            <Link
              href="/requests"
              className="inline-flex min-h-10 items-center rounded-lg border border-teal-800 px-4 py-2 text-sm font-semibold text-teal-900 transition hover:bg-teal-50"
            >
              Review department requests
            </Link>
          }
        />

        <section
          aria-label="Department summary"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6"
        >
          {summaryLabels.map((label) => (
            <MetricCard key={label} label={label} value="—" />
          ))}
        </section>

        <div className="grid gap-5 xl:grid-cols-2">
          <Panel title="Request status">
            <p className="text-sm text-stone-500">
              Request summary data is not available yet.
            </p>
          </Panel>

          <Panel title="Teams">
            <p className="text-sm text-stone-500">
              Team summary data is not available yet.
            </p>
          </Panel>

          <Panel title="Recent activity">
            <p className="text-sm text-stone-500">
              Department activity data is not available yet.
            </p>
          </Panel>

          <Panel title="Department resource history">
            <p className="text-sm text-stone-500">
              Resource history data is not available yet.
            </p>
          </Panel>
        </div>
      </div>
    </DashboardShell>
  );
}
