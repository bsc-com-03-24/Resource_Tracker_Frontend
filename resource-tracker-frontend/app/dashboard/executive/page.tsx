"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/lib/useCurrentUser";
import {
  analyticsStatus,
  analyticsTotal,
  getDashboardAnalytics,
  type DashboardAnalytics,
} from "@/lib/dashboardApi";
import { getRequests } from "@/lib/requestsApi";
import type { ResourceRequest } from "@/types/request";
import { DashboardShell } from "../_components/DashboardShell";
import { MetricCard, PageHeading, Panel } from "../_components/DashboardUI";

export default function ExecutiveDashboard() {
  const { user } = useCurrentUser();
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [priorityRequests, setPriorityRequests] = useState<ResourceRequest[]>([]);
  const [analyticsError, setAnalyticsError] = useState("");

  useEffect(() => {
    if (user?.role !== "managing_director") return;
    let cancelled = false;
    Promise.all([
      getDashboardAnalytics(),
      getRequests({ page: 0, size: 50, sort: "createdAt", direction: "desc" }),
    ])
      .then(([dashboardData, requests]) => {
        if (cancelled) return;
        setAnalytics(dashboardData);
        const priorityValue = (priority: string | undefined) => {
          if (priority === "critical") return 2;
          if (priority === "high") return 1;
          return 0;
        };
        const priority = requests
          .filter(
            (request) =>
              request.priority === "high" || request.priority === "critical",
          )
          .sort(
            (left, right) =>
              priorityValue(right.priority) - priorityValue(left.priority),
          )
          .slice(0, 5);
        setPriorityRequests(priority);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setAnalyticsError(
            error instanceof Error ? error.message : "Unable to load analytics.",
          );
          setPriorityRequests([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const departmentSummary = useMemo(
    () => [
      { department: "Operations", pending: 12, approved: 8, highPriority: 3 },
      { department: "Engineering", pending: 9, approved: 11, highPriority: 5 },
      { department: "Finance", pending: 5, approved: 7, highPriority: 1 },
      { department: "HR", pending: 4, approved: 3, highPriority: 1 },
      { department: "Projects", pending: 7, approved: 6, highPriority: 2 },
    ],
    [],
  );
  const value = (count: number | undefined) =>
    analyticsError ? "Unavailable" : (count ?? "Loading…");

  return (
    <DashboardShell
      role="managing_director"
      userName={user?.name ?? ""}
      context="Managing Director · Organization"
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
          description="Organization-wide request and inventory information from backend analytics."
        />

        <section
          aria-label="Organization summary"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <MetricCard
            label="Total requests"
            value={value(
              analytics
                ? analyticsTotal(analytics.requestsByStatus)
                : undefined,
            )}
          />
          <MetricCard
            label="Pending"
            value={value(
              analytics
                ? analyticsStatus(analytics.requestsByStatus, "PENDING")
                : undefined,
            )}
          />
          <MetricCard
            label="Approved"
            value={value(
              analytics
                ? analyticsStatus(
                    analytics.requestsByStatus,
                    "APPROVED",
                    "PARTIALLY_APPROVED",
                    "COMPLETED",
                  )
                : undefined,
            )}
          />
          <MetricCard
            label="Rejected"
            value={value(
              analytics
                ? analyticsStatus(analytics.requestsByStatus, "REJECTED")
                : undefined,
            )}
          />
          <MetricCard
            label="Cancelled"
            value={value(
              analytics
                ? analyticsStatus(analytics.requestsByStatus, "CANCELLED")
                : undefined,
            )}
          />
          <MetricCard label="Total spending" value="Unavailable" />
          <MetricCard
            label="Resources available"
            value={value(analytics?.inventory.availableQuantity)}
          />
          <MetricCard
            label="Resources issued"
            value={value(analytics?.inventory.issuedQuantity)}
          />
        </section>

        <section className="grid gap-5 xl:grid-cols-2">
          <Panel title="Department summary">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500">
                    <th className="pb-3 pr-4 font-medium">Department</th>
                    <th className="pb-3 pr-4 font-medium">Pending</th>
                    <th className="pb-3 pr-4 font-medium">Approved</th>
                    <th className="pb-3 font-medium">High priority</th>
                  </tr>
                </thead>
                <tbody>
                  {departmentSummary.map((row) => (
                    <tr
                      key={row.department}
                      className="border-b border-stone-100 last:border-0"
                    >
                      <td className="py-3 pr-4 font-medium text-stone-800">
                        {row.department}
                      </td>
                      <td className="py-3 pr-4 text-stone-600">{row.pending}</td>
                      <td className="py-3 pr-4 text-stone-600">{row.approved}</td>
                      <td className="py-3 text-stone-600">{row.highPriority}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Top 5 high priority requests">
            {priorityRequests.length === 0 ? (
              <p className="text-sm text-stone-500">
                No high-priority requests are currently listed.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500">
                      <th className="pb-3 pr-4 font-medium">Request</th>
                      <th className="pb-3 pr-4 font-medium">Priority</th>
                      <th className="pb-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {priorityRequests.map((request) => (
                      <tr
                        key={request.id}
                        className="border-b border-stone-100 last:border-0"
                      >
                        <td className="py-3 pr-4">
                          <Link
                            href={`/requests/${request.id}`}
                            className="font-medium text-teal-900 underline-offset-2 hover:underline"
                          >
                            {request.itemDescription || `Request ${request.id}`}
                          </Link>
                        </td>
                        <td className="py-3 pr-4 capitalize text-stone-700">
                          {request.priority}
                        </td>
                        <td className="py-3 capitalize text-stone-700">
                          {request.status.replaceAll("_", " ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </section>

        <Panel title="Monthly and department expenditure">
          <p className="text-sm text-stone-600">
            Monthly and department expenditure are not included in the
            documented dashboard analytics response.
          </p>
        </Panel>
      </div>
    </DashboardShell>
  );
}
