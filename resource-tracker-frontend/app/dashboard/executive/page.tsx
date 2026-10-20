import { profile } from "console";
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

export default function ExecutiveDashboard() {
  const highestSpend = Math.max(...monthlySpending.map((month) => month.amount));

  return (
    <DashboardShell
      role="managing_director"
      userName="Test Managing Director"
      context="Managing Director · Organization"
      navigation={[
        { label: "profile", href: "profile", icon: "profile" },
        { label: "Dashboard", href: "#overview", icon: "home" },
        { label: "Requests", href: "/requests", icon: "requests" },
        { label: "Inventory", href: "/inventory", icon: "resources" },
        { label: "Notifications", href: "/Notifications", icon: "activity" },
        { label: "Settings", href: "/Settings", icon: "settings" },
      ]}
    >
      <div id="overview">
        <PageHeading
          title="Executive Overview"
          description="Organization-wide requests, spending and inventory."
          action={
            <span className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
              <span className="h-2 w-2 rounded-full bg-teal-700" />
              Read only · approvals handled by Line Managers
            </span>
          }
        />

        <section aria-label="Organization summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total requests" value={20} />
          <MetricCard label="Pending" value={7} />
          <MetricCard label="Approved" value={9} />
          <MetricCard label="Rejected" value={3} />
          <MetricCard label="Cancelled" value={1} />
          <MetricCard label="Total spending" value={currency.format(12275000)} />
          <MetricCard label="Resources available" value={89} />
          <MetricCard label="Resources in use" value={91} />
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-2">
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
                  <span className="text-2xl font-bold text-teal-950">20</span>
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
            <p className="mb-4 text-xs text-stone-500">Approved requests · MWK</p>
            <div className="flex h-40 items-end justify-around gap-4 border-b border-stone-200 px-2">
              {monthlySpending.map((month) => (
                <div key={month.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-medium text-stone-600">
                    {month.amount ? `${(month.amount / 1000000).toFixed(1)}M` : "0"}
                  </span>
                  <div
                    className="w-full max-w-12 rounded-t-md bg-teal-700 transition hover:bg-teal-800"
                    style={{ height: `${month.amount ? Math.max((month.amount / highestSpend) * 68, 5) : 0}%` }}
                    aria-label={`${month.month}: ${currency.format(month.amount)}`}
                  />
                  <span className="text-xs text-stone-600">{month.month}</span>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        <section id="resources" className="mt-5">
          <Panel title="Department spending">
            <div className="space-y-4">
              {spendingByDepartment.map((department) => (
                <div key={department.name}>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-stone-800">{department.name}</span>
                    <span className="text-stone-600">{currency.format(department.amount)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                    <div className="h-full rounded-full bg-teal-800" style={{ width: `${department.share}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        <div id="activity" className="mt-5">
          <Panel title="Department summary">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-stone-100 text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="rounded-l-lg px-3 py-2 font-medium">Department</th>
                    <th className="px-3 py-2 font-medium">Spending</th>
                    <th className="px-3 py-2 font-medium">Requests</th>
                    <th className="rounded-r-lg px-3 py-2 font-medium">Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {spendingByDepartment.map((department, index) => (
                    <tr key={department.name} className="border-b border-stone-100 last:border-0">
                      <td className="py-3 pr-3 font-medium text-stone-800">{department.name}</td>
                      <td className="py-3 pr-3 text-stone-600">{currency.format(department.amount)}</td>
                      <td className="py-3 pr-3 text-stone-600">{department.requests}</td>
                      <td className="py-3 text-xs font-medium text-teal-800">
                        {index === 0 ? "↓ 20%" : index === 1 ? "↓ 10%" : index === 4 ? "New spend" : "↑ 8%"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>
    </DashboardShell>
  );
}
