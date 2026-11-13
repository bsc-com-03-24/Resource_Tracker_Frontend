
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { analyticsStatus, analyticsTotal, getDashboardAnalytics, type DashboardAnalytics } from "@/lib/dashboardApi";
import { STATUS_LABELS } from "@/types/request";
import { DashboardShell } from "../_components/DashboardShell";
import {
  MetricCard,
  PageHeading,
  Panel,
} from "../_components/DashboardUI";

const quickActions = [
  {
    title: "Manage Teams",
    description: "Create teams, edit details, delete teams, and assign members.",
    href: "/teams",
    icon: "users",
  },
  {
    title: "View Requests",
    description: "Review organization-wide requests and their statuses.",
    href: "/requests",
    icon: "clipboard",
  },
  {
    title: "View Inventory",
    description: "Review resources, availability, and usage.",
    href: "/inventory",
    icon: "package",
  },
  {
    title: "Notifications",
    description: "Check important updates and notifications.",
    href: "/Notifications",
    icon: "bell",
  },
  {
    title: "Audit Trail",
    description: "Review recorded activities across the organization.",
    href: "/audit-trail",
    icon: "history",
  },
  {
    title: "Settings",
    description: "Open the available application settings.",
    href: "/Settings",
    icon: "settings",
  },
];

export default function ExecutiveDashboard() {
  const { user } = useCurrentUser();
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [analyticsError, setAnalyticsError] = useState("");
  useEffect(() => {
    if (user?.role !== "managing_director") return;
    let cancelled = false;
    getDashboardAnalytics().then((data) => { if (!cancelled) setAnalytics(data); })
      .catch((error: unknown) => { if (!cancelled) setAnalyticsError(error instanceof Error ? error.message : "Unable to load analytics."); });
    return () => { cancelled = true; };
  }, [user]);
  const value = (count: number | undefined) => analyticsError ? "Unavailable" : count ?? "Loading…";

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
        { label: "Audit Trail", href: "/audit-trail", icon: "activity" },
        { label: "Settings", href: "/Settings", icon: "settings" },
      ]}
    >
      <div id="overview" className="space-y-5">
        <PageHeading
          title="Executive Overview"
          description="Organization-wide request and inventory information from backend analytics."
          action={
            <span className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
              <span className="h-2 w-2 rounded-full bg-teal-700" />
              Read only · approvals handled by Department Managers
            </span>
          }
        />

        {/* Organization statistics */}
        <section
          aria-label="Organization summary"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <MetricCard label="Total requests" value={value(analytics ? analyticsTotal(analytics.requestsByStatus) : undefined)} />
          <MetricCard label="Pending" value={value(analytics ? analyticsStatus(analytics.requestsByStatus, "PENDING") : undefined)} />
          <MetricCard label="Approved" value={value(analytics ? analyticsStatus(analytics.requestsByStatus, "APPROVED", "PARTIALLY_APPROVED", "COMPLETED") : undefined)} />
          <MetricCard label="Rejected" value={value(analytics ? analyticsStatus(analytics.requestsByStatus, "REJECTED") : undefined)} />
          <MetricCard label="Cancelled" value={value(analytics ? analyticsStatus(analytics.requestsByStatus, "CANCELLED") : undefined)} />
          <MetricCard label="Total spending" value="Unavailable" />
          <MetricCard label="Resources available" value={value(analytics?.inventory.availableQuantity)} />
          <MetricCard label="Resources issued" value={value(analytics?.inventory.issuedQuantity)} />
        </section>

        {/* Quick actions for the Managing Director */}
        <section aria-labelledby="quick-actions-heading">
          <div className="mb-3">
            <h2
              id="quick-actions-heading"
              className="text-xl font-bold text-teal-950"
            >
              Quick Actions
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Access the main organization management features.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                href={action.href}
                className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-700 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-teal-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-900">
                    {action.icon === "users" && (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="10" cy="7" r="4" />
                        <path d="M20 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                    )}

                    {action.icon === "clipboard" && (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="5" y="4" width="14" height="17" rx="2" />
                        <path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h3" />
                      </svg>
                    )}

                    {action.icon === "package" && (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
                        <path d="M3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5" />
                      </svg>
                    )}

                    {action.icon === "bell" && (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
                      </svg>
                    )}

                    {action.icon === "history" && (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                        <path d="M3 3v5h5M12 7v5l4 2" />
                      </svg>
                    )}

                    {action.icon === "settings" && (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="3" />
                        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" />
                      </svg>
                    )}
                  </div>

                  <span className="text-lg text-stone-400 transition group-hover:translate-x-1 group-hover:text-teal-800">
                    →
                  </span>
                </div>

                <h3 className="mt-4 font-semibold text-teal-950">
                  {action.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-stone-600">
                  {action.description}
                </p>

                <span className="mt-4 inline-block text-sm font-semibold text-teal-800">
                  Open page →
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Requests and monthly spending charts */}
        <section className="grid gap-5 xl:grid-cols-2">
          <Panel id="requests" title="Requests by status">
            {analyticsError && <p role="alert" className="text-sm text-red-700">Analytics: {analyticsError}</p>}
            {!analytics ? <p className="text-sm text-stone-500">Loading request analytics…</p> : <dl className="grid grid-cols-2 gap-x-6 divide-y divide-stone-100 sm:grid-cols-4">{Object.entries(STATUS_LABELS).map(([status, label]) => <div key={status} className="flex justify-between gap-2 py-2 text-sm"><dt>{label}</dt><dd className="font-medium">{analyticsStatus(analytics.requestsByStatus, status.toUpperCase())}</dd></div>)}</dl>}
          </Panel>

          <Panel title="Monthly spending">
            <p className="text-sm text-stone-600">Monthly spending is not included in the documented dashboard analytics response.</p>
          </Panel>
        </section>

        {/* Department spending */}
        <section id="resources">
          <Panel title="Department spending">
            <p className="text-sm text-stone-600">Department spending is not included in the documented dashboard analytics response.</p>
          </Panel>
        </section>

        {/* Inventory totals */}
        <section id="activity">
          <Panel title="Inventory totals">
            {analyticsError && <p role="alert" className="mb-2 text-sm text-red-700">Analytics: {analyticsError}</p>}
            {!analytics ? <p className="text-sm text-stone-500">Loading inventory analytics…</p> : <dl className="divide-y divide-stone-100">{[["On hand", analytics.inventory.onHandQuantity], ["Reserved", analytics.inventory.reservedQuantity], ["Unavailable", analytics.inventory.unavailableQuantity], ["Available", analytics.inventory.availableQuantity], ["Issued", analytics.inventory.issuedQuantity], ["Utilisation rate", analytics.inventory.utilisationRate]].map(([label, amount]) => <div key={String(label)} className="flex justify-between py-2 text-sm"><dt>{label}</dt><dd className="font-medium">{amount}</dd></div>)}</dl>}
          </Panel>
        </section>
      </div>
    </DashboardShell>
  );
}
