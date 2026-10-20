import Link from "next/link";
import { DashboardShell } from "../_components/DashboardShell";
import {
  MetricCard,
  PageHeading,
  Panel,
  ProgressBar,
  StatusBadge,
} from "../_components/DashboardUI";

const teams = [
  { name: "Development Team", lead: "Grace Phiri", members: 5, requests: 4, pending: 1, approved: 1 },
  { name: "QA Team", lead: "Grace Phiri", members: 3, requests: 2, pending: 1, approved: 0 },
  { name: "Infrastructure Team", lead: "Samuel Tembo", members: 3, requests: 3, pending: 0, approved: 3 },
];

const activity = [
  { initials: "GP", name: "Grace Phiri", action: "Priority changed", request: "REQ-004 · Test Mobile Devices × 5", time: "04 Oct · 10:20" },
  { initials: "GP", name: "Grace Phiri", action: "Request reviewed", request: "REQ-004 · Test Mobile Devices × 5", time: "04 Oct · 10:00" },
  { initials: "EN", name: "Esther Nkhoma", action: "Request submitted", request: "REQ-014 · Interview Tablets × 2", time: "03 Oct · 09:10" },
];

export default function DepartmentDashboard() {
  return (
    <DashboardShell
      role="department_manager"
      userName="Test Department Manager"
      context="Department Manager · Engineering"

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
          title="Engineering Department"
          description="Department overview for Test Department Manager · DEP-001"
          action={
            <Link href="#requests" className="inline-flex min-h-10 items-center rounded-lg border border-teal-800 px-4 py-2 text-sm font-semibold text-teal-900 transition hover:bg-teal-50">
              View department requests
            </Link>
          }
        />

        <section aria-label="Department summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <MetricCard label="Total teams" value={3} />
          <MetricCard label="Team members" value={11} />
          <MetricCard label="Total requests" value={9} />
          <MetricCard label="Pending" value={2} />
          <MetricCard label="Approved" value={4} />
          <MetricCard label="Rejected" value={2} />
        </section>

        <div id="requests" className="mt-5">
          <Panel title="Request status">
            <ProgressBar
              segments={[
                { label: "Pending", value: 2, color: "bg-amber-600" },
                { label: "Approved", value: 4, color: "bg-teal-800" },
                { label: "Rejected", value: 2, color: "bg-rose-300" },
                { label: "Cancelled", value: 1, color: "bg-stone-300" },
              ]}
            />
          </Panel>
        </div>

        <section id="teams" className="mt-5">
          <h2 className="mb-3 text-base font-semibold text-teal-950">Teams</h2>
          <div className="grid gap-4 lg:grid-cols-3">
            {teams.map((team) => (
              <article key={team.name} className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm shadow-stone-900/[0.02]">
                <h3 className="font-semibold text-stone-900">{team.name}</h3>
                <p className="mt-1 text-xs text-stone-500">Line Manager: {team.lead}</p>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  {[
                    ["Members", team.members],
                    ["Requests", team.requests],
                    ["Pending", team.pending],
                    ["Approved", team.approved],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg bg-stone-100 px-1 py-2">
                      <p className="font-bold text-teal-950">{value}</p>
                      <p className="mt-0.5 text-[10px] text-stone-500">{label}</p>
                    </div>
                  ))}
                </div>
                <Link href="#activity" className="mt-3 flex min-h-9 items-center justify-center gap-2 rounded-lg border border-stone-300 text-xs font-medium text-teal-900 hover:bg-teal-50">
                  View team
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-2">
          <Panel
            id="activity"
            title="Recent activity"
            action={<Link href="#activity" className="text-sm font-medium text-teal-800 hover:text-teal-950">View all →</Link>}
          >
            <ol className="divide-y divide-stone-100">
              {activity.map((event) => (
                <li key={`${event.name}-${event.action}-${event.time}`} className="flex flex-wrap gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-semibold text-teal-900">{event.initials}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-stone-800"><strong>{event.name}</strong> · {event.action}</p>
                    <p className="mt-1 text-xs text-stone-500">{event.request}</p>
                  </div>
                  <time className="shrink-0 text-right text-xs text-stone-500">{event.time}</time>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel id="resources" title="Department resource history">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="bg-stone-100 text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="rounded-l-lg px-3 py-2 font-medium">Resource</th>
                    <th className="px-3 py-2 font-medium">Qty</th>
                    <th className="px-3 py-2 font-medium">Team</th>
                    <th className="rounded-r-lg px-3 py-2 font-medium">State</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Network Switch 24-port", "2", "Infrastructure", "With team"],
                    ["UPS Battery Backup", "3", "Infrastructure", "With team"],
                    ["Standing Desks", "2", "Development", "With team"],
                    ["Server Rack", "1", "Infrastructure", "Returned"],
                  ].map(([resource, quantity, team, state]) => (
                    <tr key={resource} className="border-b border-stone-100 last:border-0">
                      <td className="py-3 pr-2 font-medium text-stone-800">{resource}</td>
                      <td className="py-3 pr-2 text-stone-600">{quantity}</td>
                      <td className="py-3 pr-2 text-stone-600">{team}</td>
                      <td className="py-3"><StatusBadge status={state === "Returned" ? "Fulfilled" : "Approved"} /></td>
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
