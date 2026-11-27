"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getRequests } from "@/lib/requestsApi";
import { getTeams, getTeamMembers, type TeamRecord } from "@/app/api/teamsApi";
import { useCurrentUser } from "@/lib/useCurrentUser";
import type { ResourceRequest } from "@/types/request";
import { DashboardShell } from "../_components/DashboardShell";
import { EmptyMessage, PageHeading, Panel, StatusBadge } from "../_components/DashboardUI";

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
        const memberResults = await Promise.allSettled(
          membership.map(team => getTeamMembers(team.id)),
        );
        if (cancelled) return;
        const nextCounts: Record<number, number> = {};
        const ledTeams: TeamRecord[] = [];
        let memberLookupFailed = false;
        memberResults.forEach((result, index) => {
          if (result.status === "rejected") {
            memberLookupFailed = true;
            console.error(
              `Could not verify Team Lead membership for team ${membership[index].id}.`,
              result.reason,
            );
            return;
          }
          nextCounts[membership[index].id] = result.value.length;
          if (
            result.value.some(
              member =>
                member.id === user.id &&
                member.role.toUpperCase() === "TEAM_LEAD",
            )
          ) {
            ledTeams.push(membership[index]);
          }
        });
        setTeams(ledTeams);
        setMemberCounts(nextCounts);
        setTeamError(memberLookupFailed);
      } else setTeamError(true);
    });
    return () => { cancelled = true; };
  }, [user, submittedRequestId]);

  // The backend request list is scoped to the authenticated Team Lead. The
  // documented request response has no teamId, so client filtering drops rows.
  const teamRequests = requests ?? [];
  const teamNameForRequest = (request: ResourceRequest) =>
    request.team ||
    teams?.find((team) => team.id === Number(request.teamId))?.name ||
    (teams?.length === 1 ? teams[0].name : "—");

  return (
    <DashboardShell role="team_lead" userName={user?.name ?? ""} context={user?.department ?? ""} navigation={[
      { label: "profile", href: "profile", icon: "profile" },
      { label: "Dashboard", href: "#overview", icon: "home" },
      { label: "Requests", href: "/requests", icon: "requests" },
      { label: "Inventory", href: "/inventory", icon: "resources" },
      { label: "Notifications", href: "/Notifications", icon: "activity" },
    ]}>
      <div id="overview">
        <PageHeading title="Team Lead Dashboard" description="Track your team's resource requests and available supplies." />

        {userLoading ? <p className="mb-4 text-sm text-stone-500">Loading your profile…</p> : null}
        {submittedRequestId && <p role="status" className="mb-4 rounded-md bg-green-50 p-4 text-sm text-green-800">Request submitted successfully. <Link href={`/requests/${encodeURIComponent(submittedRequestId)}`} className="font-semibold underline">View request</Link></p>}
        {requestError ? <p role="alert" className="mb-4 text-sm text-red-700">Request information could not be loaded.</p> : null}

        <section className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
          <Panel id="requests" title="Recent team requests" action={<Link href="/requests/team-lead" className="text-sm font-medium text-teal-800 hover:text-teal-950">View history →</Link>}>
            {requests === null ? <EmptyMessage>Request activity is unavailable.</EmptyMessage> : teamRequests.length === 0 ? <EmptyMessage>No requests have been recorded for your team.</EmptyMessage> : (
              <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-stone-500"><tr className="border-b border-stone-200"><th className="pb-3 pr-4 font-medium">Request</th><th className="pb-3 pr-4 font-medium">Quantity</th><th className="pb-3 pr-4 font-medium">Team</th><th className="pb-3 pr-4 font-medium">Priority</th><th className="pb-3 font-medium">Status</th></tr></thead>
                <tbody>{teamRequests.slice(0, 5).map(request => <tr key={request.id} className="border-b border-stone-100 last:border-0">
                  <td className="py-3 pr-4"><Link href={`/requests/${request.id}`} className="block font-medium text-stone-900 hover:underline">{request.itemDescription}</Link><span className="text-xs text-stone-500">{request.id}</span></td>
                  <td className="py-3 pr-4 text-stone-700">{request.quantity}</td><td className="py-3 pr-4 text-stone-700">{teamNameForRequest(request)}</td>
                  <td className="py-3 pr-4">{request.priority ? <StatusBadge status={request.priority[0].toUpperCase() + request.priority.slice(1)} /> : "—"}</td><td className="py-3"><StatusBadge status={statusLabel(request.status)} /></td>
                </tr>)}</tbody>
              </table></div>
            )}
          </Panel>

          <Panel id="resources" title="Team information">
            {teamError ? <EmptyMessage>Team information is unavailable.</EmptyMessage> : teams === null ? <EmptyMessage>Loading team information…</EmptyMessage> : teams.length === 0 ? <EmptyMessage>No team leadership is recorded on your profile.</EmptyMessage> : <div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-stone-500">
                    <tr className="border-b border-stone-200">
                      <th className="pb-3 pr-4 font-medium">Team</th>
                      <th className="pb-3 pr-4 font-medium">Department</th>
                      <th className="pb-3 pr-4 font-medium">Line manager</th>
                      <th className="pb-3 font-medium">Team members</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teams.map(team => <tr key={team.id} className="border-b border-stone-100 last:border-0">
                      <td className="py-3 pr-4 font-medium text-stone-800">{team.name}</td>
                      <td className="py-3 pr-4 text-stone-700">{team.department?.name ?? "—"}</td>
                      <td className="py-3 pr-4 text-stone-700">{team.manager?.name ?? "—"}</td>
                      <td className="py-3 text-stone-700">{memberCounts[team.id] ?? "Unavailable"}</td>
                    </tr>)}
                  </tbody>
                </table>
              </div>
            </div>}
          </Panel>
        </section>

      </div>
    </DashboardShell>
  );
}
