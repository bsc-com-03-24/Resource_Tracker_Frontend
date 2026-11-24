"use client";

import { useEffect, useState } from "react";
import { getTeamMembers, getTeams, type TeamRecord } from "@/app/api/teamsApi";
import { getRequests } from "@/lib/requestsApi";
import { useCurrentUser } from "@/lib/useCurrentUser";
import type { ResourceRequest } from "@/types/request";
import { DashboardShell } from "../_components/DashboardShell";
import { EmptyMessage, MetricCard, PageHeading, Panel } from "../_components/DashboardUI";

async function getDepartmentTeams(departmentId: number): Promise<TeamRecord[]> {
  const firstPage = await getTeams({
    departmentId,
    page: 0,
    size: 100,
    sort: "name",
    direction: "asc",
  });
  const remainingPages = firstPage.totalPages > 1
    ? await Promise.all(
        Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
          getTeams({
            departmentId,
            page: index + 1,
            size: 100,
            sort: "name",
            direction: "asc",
          }),
        ),
      )
    : [];

  return [firstPage, ...remainingPages]
    .flatMap((page) => page.content)
    .filter((team) => team.department?.id === departmentId);
}

export default function DepartmentDashboard() {
  const { user } = useCurrentUser();
  const department = user?.department;
  const [requests, setRequests] = useState<ResourceRequest[] | null>(null);
  const [teams, setTeams] = useState<TeamRecord[] | null>(null);
  const [memberCounts, setMemberCounts] = useState<Record<number, number | null>>({});
  const [totalMembers, setTotalMembers] = useState<number | null>(null);
  const [requestError, setRequestError] = useState("");
  const [teamError, setTeamError] = useState("");
  const [memberError, setMemberError] = useState(false);

  useEffect(() => {
    if (!user || user.role !== "department_manager") return;

    let cancelled = false;

    getRequests()
      .then((data) => {
        if (!cancelled) setRequests(data);
      })
      .catch((error: unknown) => {
        console.error("Could not load Department Manager request metrics.", error);
        if (!cancelled) setRequestError("Request metrics could not be loaded.");
      });

    if (typeof user.departmentId !== "number") {
      return () => {
        cancelled = true;
      };
    }

    getDepartmentTeams(user.departmentId)
      .then(async (departmentTeams) => {
        if (cancelled) return;
        setTeams(departmentTeams);

        const memberResults = await Promise.allSettled(
          departmentTeams.map((team) => getTeamMembers(team.id)),
        );
        if (cancelled) return;

        const nextMemberCounts: Record<number, number | null> = {};
        const memberIds = new Set<number>();
        let failed = false;
        memberResults.forEach((result, index) => {
          const team = departmentTeams[index];
          if (result.status === "fulfilled") {
            nextMemberCounts[team.id] = result.value.length;
            result.value.forEach((member) => memberIds.add(member.id));
          } else {
            console.error(`Could not load members for team ${team.id}.`, result.reason);
            nextMemberCounts[team.id] = null;
            failed = true;
          }
        });

        setMemberCounts(nextMemberCounts);
        setTotalMembers(memberIds.size);
        setMemberError(failed);
      })
      .catch((error: unknown) => {
        console.error("Could not load Department Manager teams.", error);
        if (!cancelled) setTeamError("Department teams could not be loaded.");
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const teamErrorMessage = teamError || (
    user?.role === "department_manager" && typeof user.departmentId !== "number"
      ? "Your profile does not include a department ID."
      : ""
  );
  const requestMetric = (status?: ResourceRequest["status"]) => {
    if (requestError) return "Unavailable";
    if (requests === null) return "Loading…";
    return status
      ? requests.filter((request) => request.status === status).length
      : requests.length;
  };
  const teamMetric = teamErrorMessage ? "Unavailable" : teams === null ? "Loading…" : teams.length;
  const memberMetric = teamErrorMessage || memberError
    ? "Unavailable"
    : totalMembers === null
      ? "Loading…"
      : totalMembers;

  return (
    <DashboardShell
      role="department_manager"
      userName={user?.name ?? ""}
      context={department ?? "Department"}
      navigation={[
        { label: "Profile", href: "/profile", icon: "profile" },
        { label: "Dashboard", href: "#overview", icon: "home" },
        { label: "Requests", href: "/requests", icon: "requests" },
        { label: "Inventory", href: "/inventory", icon: "resources" },
        { label: "Notifications", href: "/Notifications", icon: "activity" },
        { label: "Settings", href: "/settings", icon: "settings" },
      ]}
    >
      <div id="overview" className="space-y-5">
        <PageHeading
          title={department ? `${department} Department` : "Department Overview"}
          description="Department teams and resource request activity."
        />

        <section
          aria-label="Department summary"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6"
        >
          <MetricCard label="Total teams" value={teamMetric} />
          <MetricCard label="Team members" value={memberMetric} />
          <MetricCard label="Total requests" value={requestMetric()} />
          <MetricCard label="Pending requests" value={requestMetric("pending")} />
          <MetricCard label="Approved requests" value={requestMetric("approved")} />
          <MetricCard label="Rejected requests" value={requestMetric("rejected")} />
        </section>

        {requestError && (
          <p role="alert" className="text-sm text-red-700">{requestError}</p>
        )}
        {teamErrorMessage && (
          <p role="alert" className="text-sm text-red-700">{teamErrorMessage}</p>
        )}
        {memberError && (
          <p role="alert" className="text-sm text-red-700">
            Some team member counts could not be loaded.
          </p>
        )}

        <Panel title="Teams">
          {teamErrorMessage ? (
            <EmptyMessage>Department teams are unavailable.</EmptyMessage>
          ) : teams === null ? (
            <EmptyMessage>Loading department teams…</EmptyMessage>
          ) : teams.length === 0 ? (
            <EmptyMessage>No teams are assigned to this department.</EmptyMessage>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-stone-500">
                  <tr className="border-b border-stone-200">
                    <th className="pb-3 pr-4 font-medium">Team</th>
                    <th className="pb-3 pr-4 font-medium">Manager</th>
                    <th className="pb-3 pr-4 font-medium">Members</th>
                    <th className="pb-3 pr-4 font-medium">Projects</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.map((team) => (
                    <tr key={team.id} className="border-b border-stone-100 last:border-0">
                      <td className="py-3 pr-4 font-medium text-stone-800">{team.name}</td>
                      <td className="py-3 pr-4 text-stone-600">{team.manager?.name ?? "—"}</td>
                      <td className="py-3 pr-4 text-stone-600">
                        {memberCounts[team.id] === null
                          ? "Unavailable"
                          : memberCounts[team.id] ?? "Loading…"}
                      </td>
                      <td className="py-3 pr-4 text-stone-600">
                        {team.projects.map((project) => project.name).join(", ") || "—"}
                      </td>
                      <td className="py-3 text-stone-600">{team.active ? "Active" : "Inactive"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

      </div>
    </DashboardShell>
  );
}
