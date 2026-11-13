"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getTeams, getTeamMembers, type TeamRecord } from "@/app/api/teamsApi";
import { analyticsStatus, analyticsTotal, getDashboardAnalytics, type DashboardAnalytics } from "@/lib/dashboardApi";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { DashboardShell } from "../_components/DashboardShell";
import { EmptyMessage, MetricCard, PageHeading, Panel } from "../_components/DashboardUI";

export default function DepartmentDashboard() {
  const { user, loading: userLoading } = useCurrentUser();
  const [teams, setTeams] = useState<TeamRecord[] | null>(null);
  const [memberTotal, setMemberTotal] = useState<number | null>(null);
  const [memberCounts, setMemberCounts] = useState<Record<number, number>>({});
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [teamError, setTeamError] = useState("");
  const [analyticsError, setAnalyticsError] = useState("");

  useEffect(() => {
    if (!user || user.role !== "department_manager") return;
    let cancelled = false;
    const teamRequest = user.departmentId === undefined
      ? Promise.reject(new Error("Your account has no department assignment."))
      : getTeams({ departmentId: user.departmentId, page: 0, size: 100 });
    void Promise.allSettled([teamRequest, getDashboardAnalytics()]).then(async ([teamResult, analyticsResult]) => {
      if (cancelled) return;
      if (teamResult.status === "fulfilled") {
        const ownTeams = teamResult.value.content.filter((team) => team.department?.id === user.departmentId);
        setTeams(ownTeams);
        const members = await Promise.allSettled(ownTeams.map((team) => getTeamMembers(team.id, { page: 0, size: 1 })));
        if (cancelled) return;
        if (members.every((result) => result.status === "fulfilled")) {
          const counts: Record<number, number> = {};
          members.forEach((result, index) => { if (result.status === "fulfilled") counts[ownTeams[index].id] = result.value.totalElements; });
          setMemberCounts(counts);
          setMemberTotal(Object.values(counts).reduce((sum, count) => sum + count, 0));
        } else setTeamError("Some team member totals are unavailable.");
      } else setTeamError(teamResult.reason instanceof Error ? teamResult.reason.message : "Department teams could not be loaded.");
      if (analyticsResult.status === "fulfilled") setAnalytics(analyticsResult.value);
      else setAnalyticsError(analyticsResult.reason instanceof Error ? analyticsResult.reason.message : "Dashboard analytics could not be loaded.");
    });
    return () => { cancelled = true; };
  }, [user]);

  const value = (count: number | undefined) => analyticsError ? "Unavailable" : count ?? "Loading…";
  const resourceStats = analytics?.inventory;

  return (
    <DashboardShell role="department_manager" userName={user?.name ?? ""} context={user?.department ?? ""} navigation={[
      { label: "profile", href: "/profile", icon: "profile" },
      { label: "Dashboard", href: "#overview", icon: "home" },
      { label: "Requests", href: "/requests/department-manager", icon: "requests" },
      { label: "Inventory", href: "/inventory/department-manager", icon: "resources" },
      { label: "Notifications", href: "/Notifications", icon: "activity" },
      { label: "Settings", href: "/settings", icon: "settings" },
    ]}>
      <div id="overview">
        <PageHeading title={user?.department ? `${user.department} Department` : "Department Dashboard"}
          description="Department requests and inventory from the current backend analytics."
          action={<Link href="/requests/department-manager" className="inline-flex min-h-10 items-center rounded-lg border border-teal-800 px-4 py-2 text-sm font-semibold text-teal-900 transition hover:bg-teal-50">Review department requests</Link>} />

        {userLoading && <p className="mb-4 text-sm text-stone-500">Loading your profile…</p>}
        {teamError && <p role="alert" className="mb-4 text-sm text-red-700">{teamError}</p>}
        {analyticsError && <p role="alert" className="mb-4 text-sm text-red-700">Analytics: {analyticsError}</p>}

        <section aria-label="Department summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <MetricCard label="Total teams" value={teams === null ? "Loading…" : teams.length} detail="In your department" />
          <MetricCard label="Team members" value={memberTotal ?? (teams === null ? "Loading…" : "Unavailable")} detail="Across department teams" />
          <MetricCard label="Total requests" value={value(analytics ? analyticsTotal(analytics.requestsByStatus) : undefined)} detail="Backend visible requests" />
          <MetricCard label="Pending" value={value(analytics ? analyticsStatus(analytics.requestsByStatus, "PENDING") : undefined)} detail="Awaiting a decision" />
          <MetricCard label="Approved" value={value(analytics ? analyticsStatus(analytics.requestsByStatus, "APPROVED", "PARTIALLY_APPROVED", "COMPLETED") : undefined)} detail="Approved or completed" />
          <MetricCard label="Rejected" value={value(analytics ? analyticsStatus(analytics.requestsByStatus, "REJECTED") : undefined)} detail="Declined requests" />
        </section>

        <section className="mt-5">
          <Panel title="Teams in your department">
            {teams === null ? <EmptyMessage>{teamError || "Loading department teams…"}</EmptyMessage> : teams.length === 0 ? <EmptyMessage>No teams are recorded for this department.</EmptyMessage> : (
              <div className="grid gap-4 lg:grid-cols-3">
                {teams.map((team) => <article key={team.id} className="rounded-xl border border-stone-200 bg-white p-4">
                  <h3 className="font-semibold text-stone-900">{team.name}</h3>
                  <p className="mt-1 text-xs text-stone-500">Team Lead: {team.manager?.name ?? "—"}</p>
                  <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                    {[["Members", memberCounts[team.id] ?? "Unavailable"], ["Requests", "Unavailable"], ["Pending", "Unavailable"], ["Approved", "Unavailable"]].map(([label, count]) => <div key={label} className="rounded-lg bg-stone-100 px-1 py-2"><p className="font-bold text-teal-950">{count}</p><p className="mt-0.5 text-[10px] text-stone-500">{label}</p></div>)}
                  </div>
                  <Link href="/teams" className="mt-3 flex min-h-9 items-center justify-center rounded-lg border border-stone-300 text-xs font-medium text-teal-900 hover:bg-teal-50">View team directory</Link>
                </article>)}
              </div>
            )}
          </Panel>
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-2">
          <Panel title="Request status">
            {!analytics ? <EmptyMessage>{analyticsError || "Loading request analytics…"}</EmptyMessage> : <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[["Pending", "PENDING"], ["Queried", "QUERIED"], ["Approved", "APPROVED"], ["Partially approved", "PARTIALLY_APPROVED"], ["Completed", "COMPLETED"], ["Rejected", "REJECTED"], ["Waitlisted", "WAITLISTED"], ["Cancelled", "CANCELLED"]].map(([label, status]) => <div key={status} className="rounded-lg bg-stone-50 p-4"><dt className="text-xs text-stone-500">{label}</dt><dd className="mt-1 text-2xl font-semibold text-teal-950">{analyticsStatus(analytics.requestsByStatus, status)}</dd></div>)}
            </dl>}
          </Panel>
          <Panel title="Department inventory totals">
            {!resourceStats ? <EmptyMessage>{analyticsError || "Loading inventory analytics…"}</EmptyMessage> : <dl className="divide-y divide-stone-100">
              {[["On hand", resourceStats.onHandQuantity], ["Reserved", resourceStats.reservedQuantity], ["Unavailable", resourceStats.unavailableQuantity], ["Available", resourceStats.availableQuantity], ["Issued", resourceStats.issuedQuantity], ["Utilisation rate", resourceStats.utilisationRate]].map(([label, count]) => <div key={String(label)} className="flex justify-between py-2 text-sm"><dt>{label}</dt><dd className="font-medium">{count}</dd></div>)}
            </dl>}
            <div className="mt-3 flex flex-wrap gap-4"><Link href="/inventory/department-manager" className="text-sm font-semibold text-teal-800 hover:text-teal-950">View department inventory →</Link><Link href="/requests/department-manager" className="text-sm font-semibold text-teal-800 hover:text-teal-950">View request history →</Link></div>
          </Panel>
        </section>
      </div>
    </DashboardShell>
  );
}
