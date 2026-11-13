"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getRequests } from "@/lib/requestsApi";
import { getTeams, getTeamMembers, type TeamRecord } from "@/app/api/teamsApi";
import { useCurrentUser } from "@/lib/useCurrentUser";
import type { ResourceRequest } from "@/types/request";
import { DashboardShell } from "../_components/DashboardShell";
import { EmptyMessage, MetricCard, PageHeading, Panel, StatusBadge } from "../_components/DashboardUI";

const dateLabel = (value: string) => value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString() : "—";
const statusLabel = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, letter => letter.toUpperCase());

export default function TeamLeadDashboard() {
  const searchParams = useSearchParams();
  const submittedRequestId = searchParams.get("requestSubmitted");
  const { user, loading: userLoading } = useCurrentUser();
  const [requests, setRequests] = useState<ResourceRequest[] | null>(null);
  const [teams, setTeams] = useState<TeamRecord[] | null>(null);
  const [memberCounts, setMemberCounts] = useState<Record<number, number>>({});
  const [requestError, setRequestError] = useState(false);
  const [teamError, setTeamError] = useState(false);

  useEffect(() => {
    if (!user || user.role !== "team_lead") return;
    let cancelled = false;
    Promise.allSettled([
      getRequests(),
      getTeams({ page: 0, size: 100 }),
    ]).then(async ([requestResult, teamResult]) => {
      if (cancelled) return;
      if (requestResult.status === "fulfilled") setRequests(requestResult.value);
      else setRequestError(true);
      if (teamResult.status === "fulfilled") {
        const membership = teamResult.value.content.filter(team => user.teamIds?.includes(team.id));
        setTeams(membership);
        const counts = await Promise.allSettled(membership.map(team => getTeamMembers(team.id, { page: 0, size: 1 })));
        if (cancelled) return;
        const nextCounts: Record<number, number> = {};
        counts.forEach((result, index) => {
          if (result.status === "fulfilled") nextCounts[membership[index].id] = result.value.totalElements;
        });
        setMemberCounts(nextCounts);
      } else setTeamError(true);
    });
    return () => { cancelled = true; };
  }, [user, submittedRequestId]);

  // The backend request list is scoped to the authenticated Team Lead. The
  // documented request response has no teamId, so client filtering drops rows.
  const teamRequests = requests ?? [];
  const count = (statuses: ResourceRequest["status"][]) => requests === null ? "—" : teamRequests.filter(request => statuses.includes(request.status)).length;

  return (
    <DashboardShell role="team_lead" userName={user?.name ?? ""} context={user?.department ?? ""} navigation={[
      { label: "profile", href: "profile", icon: "profile" },
      { label: "Dashboard", href: "#overview", icon: "home" },
      { label: "Requests", href: "/requests", icon: "requests" },
      { label: "Inventory", href: "/inventory", icon: "resources" },
      { label: "Notifications", href: "/Notifications", icon: "activity" },
      { label: "Settings", href: "/settings", icon: "settings" },
    ]}>
      <div id="overview">
        <PageHeading title="Team Lead Dashboard" description="Track your team's resource requests and available supplies." action={
          <Link href="/requests/team-lead" className="inline-flex min-h-10 items-center justify-center rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-900">
            + New resource request
          </Link>
        } />

        {userLoading ? <p className="mb-4 text-sm text-stone-500">Loading your profile…</p> : null}
        {submittedRequestId && <p role="status" className="mb-4 rounded-md bg-green-50 p-4 text-sm text-green-800">Request submitted successfully. <Link href={`/requests/${encodeURIComponent(submittedRequestId)}`} className="font-semibold underline">View request</Link></p>}
        {requestError ? <p role="alert" className="mb-4 text-sm text-red-700">Request information could not be loaded.</p> : null}
        <section aria-label="Team request summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total requests" value={requests === null ? "—" : teamRequests.length} detail={requests === null ? "Unavailable" : "Requests for your team"} />
          <MetricCard label="Pending" value={count(["pending"])} detail="Awaiting a decision" />
          <MetricCard label="Approved" value={count(["approved", "partially_approved", "completed"])} detail="Approved or completed" />
          <MetricCard label="Rejected or queried" value={count(["rejected", "queried"])} detail="Review feedback" />
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
          <Panel id="requests" title="Recent team requests" action={<a href="#history" className="text-sm font-medium text-teal-800 hover:text-teal-950">View history →</a>}>
            {requests === null ? <EmptyMessage>Request activity is unavailable.</EmptyMessage> : teamRequests.length === 0 ? <EmptyMessage>No requests have been recorded for your team.</EmptyMessage> : (
              <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-stone-500"><tr className="border-b border-stone-200"><th className="pb-3 pr-4 font-medium">Request</th><th className="pb-3 pr-4 font-medium">Quantity</th><th className="pb-3 pr-4 font-medium">Needed by</th><th className="pb-3 pr-4 font-medium">Priority</th><th className="pb-3 font-medium">Status</th></tr></thead>
                <tbody>{teamRequests.slice(0, 5).map(request => <tr key={request.id} className="border-b border-stone-100 last:border-0">
                  <td className="py-3 pr-4"><Link href={`/requests/${request.id}`} className="block font-medium text-stone-900 hover:underline">{request.itemDescription}</Link><span className="text-xs text-stone-500">{request.id}</span></td>
                  <td className="py-3 pr-4 text-stone-700">{request.quantity}</td><td className="py-3 pr-4 text-stone-700">{dateLabel(request.requiredDate)}</td>
                  <td className="py-3 pr-4">{request.priority ? <StatusBadge status={request.priority[0].toUpperCase() + request.priority.slice(1)} /> : "—"}</td><td className="py-3"><StatusBadge status={statusLabel(request.status)} /></td>
                </tr>)}</tbody>
              </table></div>
            )}
          </Panel>

          <Panel id="resources" title="Team information">
            {teamError ? <EmptyMessage>Team information is unavailable.</EmptyMessage> : teams === null ? <EmptyMessage>Loading team information…</EmptyMessage> : teams.length === 0 ? <EmptyMessage>No team membership is recorded on your profile.</EmptyMessage> : <dl className="divide-y divide-stone-100 text-sm">
              {teams.map(team => <div key={team.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex justify-between gap-3"><dt className="text-stone-500">Team</dt><dd className="text-right font-medium text-stone-800">{team.name}</dd></div>
                <div className="mt-2 flex justify-between gap-3"><dt className="text-stone-500">Department</dt><dd className="text-right font-medium text-stone-800">{team.department?.name ?? "—"}</dd></div>
                <div className="mt-2 flex justify-between gap-3"><dt className="text-stone-500">Line manager</dt><dd className="text-right font-medium text-stone-800">{team.manager?.name ?? "—"}</dd></div>
                <div className="mt-2 flex justify-between gap-3"><dt className="text-stone-500">Team members</dt><dd className="text-right font-medium text-stone-800">{memberCounts[team.id] ?? "Unavailable"}</dd></div>
              </div>)}
            </dl>}
            <div className="mt-5 rounded-lg bg-stone-50 p-4"><p className="text-sm font-medium text-stone-800">Resource summary unavailable</p><p className="mt-1 text-xs text-stone-500">The documented Inventory API does not provide team-level resource summaries.</p></div>
          </Panel>
        </section>

        <div id="history" className="mt-5"><Panel id="new-request" title="Need more resources?"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-stone-600">Submit a request for your team and follow its progress here.</p><Link href="/requests/team-lead" className="text-sm font-semibold text-teal-800 hover:text-teal-950">Review team requests →</Link></div></Panel></div>
      </div>
    </DashboardShell>
  );
}
