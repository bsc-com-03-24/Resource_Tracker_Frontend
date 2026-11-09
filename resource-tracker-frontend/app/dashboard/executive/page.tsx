
import Link from "next/link";
import { DashboardShell } from "../_components/DashboardShell";
import {
  MetricCard,
  PageHeading,
  Panel,
  ProgressBar,
} from "../_components/DashboardUI";

const spendingByDepartment = [
  { name: "Engineering", amount: 3800000, requests: 9, share: 100 },
  { name: "Operations", amount: 3200000, requests: 3, share: 84 },
  { name: "Human Resources", amount: 2540000, requests: 2, share: 67 },
  { name: "Marketing", amount: 2300000, requests: 3, share: 61 },
  { name: "Finance", amount: 575000, requests: 3, share: 15 },
];

const monthlySpending = [
  { month: "Jul", amount: 1800000 },
  { month: "Aug", amount: 2400000 },
  { month: "Sep", amount: 3800000 },
  { month: "Oct", amount: 0 },
];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "MWK",
  maximumFractionDigits: 0,
});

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
  const highestSpend = Math.max(
    ...monthlySpending.map((month) => month.amount),
    1
  );

  return (
    <DashboardShell
      role="managing_director"
      userName="Test Managing Director"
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
          description="Organization-wide requests, spending and inventory."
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
          <MetricCard label="Total requests" value={20} />
          <MetricCard label="Pending" value={7} />
          <MetricCard label="Approved" value={9} />
          <MetricCard label="Rejected" value={3} />
          <MetricCard label="Cancelled" value={1} />
          <MetricCard
            label="Total spending"
            value={currency.format(12275000)}
          />
          <MetricCard label="Resources available" value={89} />
          <MetricCard label="Resources in use" value={91} />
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
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div
                role="img"
                aria-label="20 total requests: 7 pending, 9 approved, 3 rejected, 1 cancelled"
                className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full"
                style={{
                  background:
                    "conic-gradient(#b45309 0deg 126deg, #115e59 126deg 288deg, #fda4af 288deg 342deg, #d6d3d1 342deg 360deg)",
                }}
              >
                <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white">
                  <span className="text-2xl font-bold text-teal-950">
                    20
                  </span>
                  <span className="text-xs text-stone-500">requests</span>
                </div>
              </div>

              <div className="w-full">
                <ProgressBar
                  segments={[
                    { label: "Pending", value: 7, color: "bg-amber-700" },
                    { label: "Approved", value: 9, color: "bg-teal-800" },
                    { label: "Rejected", value: 3, color: "bg-rose-300" },
                    { label: "Cancelled", value: 1, color: "bg-stone-300" },
                  ]}
                />
              </div>
            </div>
          </Panel>

          <Panel title="Monthly spending">
            <p className="mb-4 text-xs text-stone-500">
              Approved requests · MWK
            </p>

            <div className="flex h-40 items-end justify-around gap-4 border-b border-stone-200 px-2">
              {monthlySpending.map((month) => (
                <div
                  key={month.month}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-[10px] font-medium text-stone-600">
                    {month.amount
                      ? `${(month.amount / 1000000).toFixed(1)}M`
                      : "0"}
                  </span>

                  <div
                    className="w-full max-w-12 rounded-t-md bg-teal-700 transition hover:bg-teal-800"
                    style={{
                      height: month.amount
                        ? `${Math.max(
                            (month.amount / highestSpend) * 68,
                            5
                          )}%`
                        : "0%",
                    }}
                    aria-label={`${month.month}: ${currency.format(
                      month.amount
                    )}`}
                  />

                  <span className="text-xs text-stone-600">
                    {month.month}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        {/* Department spending */}
        <section id="resources">
          <Panel title="Department spending">
            <div className="space-y-4">
              {spendingByDepartment.map((department) => (
                <div key={department.name}>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-stone-800">
                      {department.name}
                    </span>
                    <span className="text-stone-600">
                      {currency.format(department.amount)}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-teal-800"
                      style={{ width: `${department.share}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        {/* Department summary */}
        <section id="activity">
          <Panel title="Department summary">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-stone-100 text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="rounded-l-lg px-3 py-2 font-medium">
                      Department
                    </th>
                    <th className="px-3 py-2 font-medium">Spending</th>
                    <th className="px-3 py-2 font-medium">Requests</th>
                    <th className="rounded-r-lg px-3 py-2 font-medium">
                      Trend
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {spendingByDepartment.map((department, index) => (
                    <tr
                      key={department.name}
                      className="border-b border-stone-100 last:border-0"
                    >
                      <td className="py-3 pr-3 font-medium text-stone-800">
                        {department.name}
                      </td>

                      <td className="py-3 pr-3 text-stone-600">
                        {currency.format(department.amount)}
                      </td>

                      <td className="py-3 pr-3 text-stone-600">
                        {department.requests}
                      </td>

                      <td className="py-3 text-xs font-medium text-teal-800">
                        {index === 0
                          ? "↓ 20%"
                          : index === 1
                            ? "↓ 10%"
                            : index === 4
                              ? "New spend"
                              : "↑ 8%"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </section>
      </div>
    </DashboardShell>
  );
}
