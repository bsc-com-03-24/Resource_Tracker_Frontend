"use client";

import { useCurrentUser } from "@/lib/useCurrentUser";
import { DashboardShell } from "../_components/DashboardShell";
import { MetricCard, PageHeading, Panel } from "../_components/DashboardUI";

const summaryLabels = [
  "Total requests",
  "Pending requests",
  "Approved requests",
  "Rejected requests",
  "Cancelled requests",
  "Total spending",
  "Resources available",
  "Resources in use",
];

export default function ExecutiveDashboard() {
  const { user } = useCurrentUser();

  return (
    <DashboardShell
      role="managing_director"
      userName={user?.name ?? ""}
      context="Organization"
      navigation={[
        { label: "My Profile", href: "/profile", icon: "profile" },
        { label: "Dashboard", href: "/dashboard/executive", icon: "home" },
        { label: "Teams", href: "/teams", icon: "team" },
        { label: "Requests", href: "/requests", icon: "requests" },
        { label: "Inventory", href: "/inventory", icon: "resources" },
        { label: "Notifications", href: "/Notifications", icon: "activity" },
        { label: "Settings", href: "/settings", icon: "settings" },
      ]}
    >
      <div id="overview" className="space-y-5">
        <PageHeading
          title="Executive Overview"
          description="Organization-wide requests, spending, and inventory."
          action={
            <span className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
              <span className="h-2 w-2 rounded-full bg-teal-700" />
              Read only · approvals handled by Department Managers
            </span>
          }
        />

        <section
          aria-label="Organization summary"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          {summaryLabels.map((label) => (
            <MetricCard key={label} label={label} value="—" />
          ))}
        </section>

        <section className="grid gap-5 xl:grid-cols-2">
          <Panel title="Requests by status">
            <p className="text-sm text-stone-500">
              Request summary data is not available yet.
            </p>
          </Panel>

          <Panel title="Monthly spending">
            <p className="text-sm text-stone-500">
              Spending data is not available yet.
            </p>
          </Panel>

          <Panel title="Department spending">
            <p className="text-sm text-stone-500">
              Department spending data is not available yet.
            </p>
          </Panel>

          <Panel title="Department summary">
            <p className="text-sm text-stone-500">
              Department summary data is not available yet.
            </p>
          </Panel>
        </section>
      </div>
    </DashboardShell>
  );
}
