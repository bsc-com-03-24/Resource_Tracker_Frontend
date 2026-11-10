"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getTeams, getTeamMembers, type TeamRecord } from "@/app/api/teamsApi";
import { getRequests } from "@/lib/requestsApi";
import { useCurrentUser } from "@/lib/useCurrentUser";
import type { ResourceRequest } from "@/types/request";
import { DashboardShell } from "../_components/DashboardShell";
import { EmptyMessage, MetricCard, PageHeading, Panel } from "../_components/DashboardUI";

type TeamStats = { members: number | null; requests: number; pending: number; approved: number };

export default function DepartmentDashboard() {
  const { user, loading: userLoading } = useCurrentUser();
  const [teams, setTeams] = useState<TeamRecord[] | null>(null);
  const [totalTeams, setTotalTeams] = useState<number | null>(null);
  const [requests, setRequests] = useState<ResourceRequest[] | null>(null);
  const [teamStats, setTeamStats] = useState<Record<number, TeamStats>>({});
  const [teamError, setTeamError] = useState(false);
  const [requestError, setRequestError] = useState(false);

  useEffect(() => {
    if (!user || user.role !== "department_manager" || user.departmentId === undefined) return;
    let cancelled = false;
    void Promise.allSettled([
      getTeams({ departmentId: user.departmentId, page: 0, size: 100 }),
      getRequests({ page: 0, size: 100 }),
    ]).then(async ([teamResult, requestResult]) => {
      if (cancelled) return;
      if (teamResult.status === "fulfilled") {
        const deptTeams = teamResult.value.content.filter(team => team.department?.id === user.departmentId);
        setTeams(deptTeams);
        setTotalTeams(teamResult.value.totalElements);
        const memberResults = await Promise.allSettled(deptTeams.map(team => getTeamMembers(team.id, { page: 0, size: 1 })));
        if (cancelled) return;
        const counts: Record<number, TeamStats> = {};
        deptTeams.forEach((team, index) => {
          counts[team.id] = {
            members: memberResults[index].status === "fulfilled" ? memberResults[index].value.totalElements : null,
            requests: 0, pending: 0, approved: 0,
          };
        });
        setTeamStats(counts);
      } else setTeamError(true);
      if (requestResult.status === "fulfilled") setRequests(requestResult.value);
      else setRequestError(true);
    });
    return () => { cancelled = true; };
  }, [user]);

  const scopedRequests = useMemo(() => {
    if (!requests || !teams) return null;
    const teamIds = new Set(teams.map(team => team.id));
    return requests.filter(request => teamIds.has(Number(request.teamId)));
  }, [requests, teams]);

  const statsByTeam = useMemo(() => {
    const next = { ...teamStats };
    for (const request of scopedRequests ?? []) {
      const id = Number(request.teamId);
      const stats = next[id];
      if (!stats) continue;
      stats.requests += 1;
      if (request.status === "pending" || request.status === "under_review") stats.pending += 1;
      if (request.status === "approved") stats.approved += 1;
    }
    return next;
  }, [teamStats, scopedRequests]);

  const countStatus = (status: ResourceRequest["status"]) =>
    scopedRequests === null ? "—" : scopedRequests.filter(request => request.status === status).length;
  const memberTotal = teams === null ? "—" : teams.every(team => statsByTeam[team.id]?.members !== null)
    ? teams.reduce((sum, team) => sum + (statsByTeam[team.id]?.members ?? 0), 0)
    : "Unavailable";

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
          description={user?.department ? `Department overview for ${user.department}.` : "Department overview."}
          action={<Link href="/requests/department-manager" className="inline-flex min-h-10 items-center rounded-lg border border-teal-800 px-4 py-2 text-sm font-semibold text-teal-900 transition hover:bg-teal-50">Review department requests</Link>} />

        {userLoading && <p className="mb-4 text-sm text-stone-500">Loading your profile…</p>}
        {!userLoading && user?.role === "department_manager" && user.departmentId === undefined && <p role="alert" className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Your account has no department assignment. Ask an administrator to assign one.</p>}
        {teamError && <p role="alert" className="mb-4 text-sm text-red-700">Department teams could not be loaded.</p>}
        {requestError && <p role="alert" className="mb-4 text-sm text-red-700">Department requests could not be loaded.</p>}

        <section aria-label="Department summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <MetricCard label="Total teams" value={totalTeams ?? (teams === null ? "—" : teams.length)} detail={teamError ? "Unavailable" : "In your department"} />
          <MetricCard label="Team members" value={memberTotal} detail="Across department teams" />
          <MetricCard label="Total requests" value={scopedRequests === null ? "—" : scopedRequests.length} detail="For department teams" />
          <MetricCard label="Pending" value={countStatus("pending")} detail="Awaiting a decision" />
          <MetricCard label="Approved" value={countStatus("approved")} detail="Approved requests" />
          <MetricCard label="Rejected" value={countStatus("rejected")} detail="Declined requests" />
        </section>

        <section className="mt-5">
          <Panel title="Teams in your department">
            {teams === null ? <EmptyMessage>{teamError ? "Team information is unavailable." : "Loading department teams…"}</EmptyMessage> : teams.length === 0 ? <EmptyMessage>No teams are recorded for this department.</EmptyMessage> : (
              <div className="grid gap-4 lg:grid-cols-3">
                {teams.map(team => {
                  const stat = statsByTeam[team.id];
                  return <article key={team.id} className="rounded-xl border border-stone-200 bg-white p-4">
                    <h3 className="font-semibold text-stone-900">{team.name}</h3>
                    <p className="mt-1 text-xs text-stone-500">Team Lead: {team.manager?.name ?? "—"}</p>
                    <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                      {[["Members", stat?.members ?? "Unavailable"], ["Requests", stat?.requests ?? 0], ["Pending", stat?.pending ?? 0], ["Approved", stat?.approved ?? 0]].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-stone-100 px-1 py-2"><p className="font-bold text-teal-950">{value}</p><p className="mt-0.5 text-[10px] text-stone-500">{label}</p></div>)}
                    </div>
                    <Link href="/teams" className="mt-3 flex min-h-9 items-center justify-center rounded-lg border border-stone-300 text-xs font-medium text-teal-900 hover:bg-teal-50">View team directory</Link>
                  </article>;
                })}
              </div>
            )}
          </Panel>
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-2">
          <Panel title="Request status">
            {scopedRequests === null ? <EmptyMessage>{requestError ? "Request information is unavailable." : "Loading requests…"}</EmptyMessage> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([["Pending", "pending"], ["Approved", "approved"], ["Rejected", "rejected"], ["Cancelled", "cancelled"]] as const).map(([label, status]) => <div key={status} className="rounded-lg bg-stone-50 p-4"><p className="text-xs text-stone-500">{label}</p><p className="mt-1 text-2xl font-semibold text-teal-950">{countStatus(status)}</p></div>)}
            </div>}
          </Panel>
          <Panel title="Department resource records">
            <p className="text-sm text-stone-600">Review resource inventory and the request history for your department.</p>
            <div className="mt-3 flex flex-wrap gap-4">
              <Link href="/inventory/department-manager" className="text-sm font-semibold text-teal-800 hover:text-teal-950">View department inventory →</Link>
              <Link href="/requests/department-manager" className="text-sm font-semibold text-teal-800 hover:text-teal-950">View request history →</Link>
            </div>
          </Panel>
        </section>
      </div>
    </DashboardShell>
  );
}
