import Link from "next/link";
import { DashboardShell } from "../_components/DashboardShell";
import {
  MetricCard,
  PageHeading,
  Panel,
  StatusBadge,
} from "../_components/DashboardUI";

const requests = [
  { id: "REQ-021", title: "First aid kits", quantity: 12, date: "12 Oct 2026", status: "Pending", priority: "Urgent" },
  { id: "REQ-018", title: "Cleaning supplies", quantity: 15, date: "11 Oct 2026", status: "Fulfilled", priority: "Low" },
  { id: "REQ-014", title: "Desk lamps", quantity: 9, date: "09 Oct 2026", status: "Rejected", priority: "Low" },
];

export default function TeamLeadDashboard() {
  return (
    <DashboardShell
      role="team_lead"
      userName="Test Team Lead"
      context="Development Team · Engineering"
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
          title="Team Lead Dashboard"
          description="Track your team's resource requests and available supplies."
          action={
            <Link
              href="#new-request"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-900"
            >
              + New resource request
            </Link>
          }
        />

        <section aria-label="Team request summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total requests" value={8} detail="All team requests" />
          <MetricCard label="Pending" value={2} detail="Awaiting a decision" />
          <MetricCard label="Approved" value={4} detail="Ready to fulfil" />
          <MetricCard label="Rejected" value={2} detail="Review feedback" />
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
          <Panel
            id="requests"
            title="Recent team requests"
            action={
              <a href="#history" className="text-sm font-medium text-teal-800 hover:text-teal-950">
                View history →
              </a>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-stone-500">
                  <tr className="border-b border-stone-200">
                    <th className="pb-3 pr-4 font-medium">Request</th>
                    <th className="pb-3 pr-4 font-medium">Quantity</th>
                    <th className="pb-3 pr-4 font-medium">Needed by</th>
                    <th className="pb-3 pr-4 font-medium">Priority</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((request) => (
                    <tr key={request.id} className="border-b border-stone-100 last:border-0">
                      <td className="py-3 pr-4">
                        <span className="block font-medium text-stone-900">{request.title}</span>
                        <span className="text-xs text-stone-500">{request.id}</span>
                      </td>
                      <td className="py-3 pr-4 text-stone-700">{request.quantity}</td>
                      <td className="py-3 pr-4 text-stone-700">{request.date}</td>
                      <td className="py-3 pr-4"><StatusBadge status={request.priority} /></td>
                      <td className="py-3"><StatusBadge status={request.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel id="resources" title="Team information">
            <dl className="divide-y divide-stone-100 text-sm">
              {[
                ["Team", "Development Team"],
                ["Department", "Engineering"],
                ["Line manager", "Grace Phiri"],
                ["Team members", "5"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <dt className="text-stone-500">{label}</dt>
                  <dd className="text-right font-medium text-stone-800">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 rounded-lg bg-stone-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-stone-800">First aid kits</span>
                <span className="text-sm font-semibold text-teal-900">8 available</span>
              </div>
              <p className="mt-1 text-xs text-stone-500">Central store · Safety</p>
            </div>
          </Panel>
        </section>

        <div id="history" className="mt-5">
          <Panel id="new-request" title="Need more resources?">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-stone-600">
                Submit a request for your team and follow its progress here.
              </p>
              <Link href="#requests" className="text-sm font-semibold text-teal-800 hover:text-teal-950">
                Review team requests →
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </DashboardShell>
  );
}
