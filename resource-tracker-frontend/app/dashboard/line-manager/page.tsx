import { DashboardShell } from "../_components/DashboardShell";
import { MetricCard, PageHeading, Panel } from "../_components/DashboardUI";
import { RequestPriorityQueue } from "../_components/RequestPriorityQueue";

export default function LineManagerDashboard() {
  return (
    <DashboardShell
      role="line_manager"
      userName="Test Line Manager"
      context="Line Manager · Engineering"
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
          title="Line Manager Dashboard"
          description="Review, prioritise and decide on resource requests."
          action={
            <span className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
              <span className="h-2 w-2 rounded-full bg-teal-700" />
              Engineering · read and review
            </span>
          }
        />

        <section aria-label="Request summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Pending requests" value={7} />
          <MetricCard label="High priority" value={3} />
          <MetricCard label="Approved requests" value={9} />
          <MetricCard label="Rejected requests" value={3} />
        </section>

        <div className="mt-5">
          <RequestPriorityQueue />
        </div>

        <div id="history" className="mt-5">
          <Panel title="Review queue">
            <p className="text-sm text-stone-600">
              Seven requests are waiting for your review. Requests above are ordered by priority and requested date.
            </p>
          </Panel>
        </div>
      </div>
    </DashboardShell>
  );
}
