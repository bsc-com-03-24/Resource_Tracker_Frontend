import Link from "next/link";
import { useEffect, useState } from "react";
import { getTeam } from "@/app/api/teamsApi";
import type { ResourceRequest } from "@/types/request";
import StatusBadge from "./StatusBadge";

interface Props {
  requests: ResourceRequest[];
  /** Where each request opens (its own details page) */
  hrefFor: (request: ResourceRequest) => string;
  showPriority?: boolean;
  tableView?: boolean;
  emptyMessage?: string;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function RequestTable({
  requests,
  hrefFor,
  showPriority,
}: Pick<Props, "requests" | "hrefFor" | "showPriority">) {
  const [teamNames, setTeamNames] = useState<Record<string, string>>({});
  const teamIdKey = Array.from(
    new Set(requests.map((request) => request.teamId).filter((id) => /^\d+$/.test(id))),
  ).join(",");

  useEffect(() => {
    let cancelled = false;
    const teamIds = teamIdKey ? teamIdKey.split(",") : [];

    Promise.allSettled(teamIds.map((id) => getTeam(Number(id)))).then((results) => {
      if (cancelled) return;

      const resolved: Record<string, string> = {};
      results.forEach((result, index) => {
        const id = teamIds[index];
        if (result.status === "fulfilled") {
          resolved[id] = result.value.name;
        } else {
          console.error(`Could not load team ${id} for a resource request.`, result.reason);
          resolved[id] = "Team unavailable";
        }
      });
      setTeamNames((current) => ({ ...current, ...resolved }));
    });

    return () => {
      cancelled = true;
    };
  }, [teamIdKey]);

  return (
    <div className="overflow-x-auto rounded-xl border border-white bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b bg-[#f8f8f5] text-[#64716c]">
            <th className="p-3">Request</th>
            <th className="p-3">Team</th>
            <th className="p-3">Quantity</th>
            <th className="p-3">Date</th>
            <th className="p-3">Status</th>
            {showPriority && <th className="p-3">Priority</th>}
            <th className="p-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((r) => {
            const teamName = /^\d+$/.test(r.teamId)
              ? teamNames[r.teamId] ?? "Loading team…"
              : r.team && !/^\d+$/.test(r.team)
                ? r.team
                : "Team unavailable";

            return (
              <tr key={r.id} className="border-b last:border-0">
                <td className="p-3 font-medium">
                  <div>{r.itemDescription}</div>
                  <div className="text-xs font-normal text-[#64716c]">
                    {r.requestNumber || r.id} · {r.resourceSource === "external" ? "External" : "Internal"}
                  </div>
                </td>
                <td className="p-3">{teamName}</td>
                <td className="p-3">{r.quantity}</td>
                <td className="p-3">{new Date(r.createdAt).toLocaleDateString()}</td>
                <td className="p-3"><StatusBadge status={r.status} /></td>
                {showPriority && <td className="p-3">{r.priority ? cap(r.priority) : "—"}</td>}
                <td className="p-3">
                  <Link
                    href={hrefFor(r)}
                    className="inline-flex rounded-md bg-[#1f3d36] px-2 py-1 text-xs font-medium text-white hover:bg-[#17312b]"
                  >
                    View
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function RequestList({
  requests,
  hrefFor,
  showPriority = false,
  tableView = false,
  emptyMessage = "No requests match your filters.",
}: Props) {
  if (requests.length === 0) {
    return (
      <p className="rounded-xl border border-white bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
        {emptyMessage}
      </p>
    );
  }

  if (tableView) return <RequestTable requests={requests} hrefFor={hrefFor} showPriority={showPriority} />;

  return (
    <ul className="space-y-5">
      {requests.map((r) => (
        <li key={r.id}>
          <Link
            href={hrefFor(r)}
            className="block rounded-xl border border-white bg-white p-4 shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-teal-950"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="text-base font-medium text-black">{r.itemDescription}</span>
              <StatusBadge status={r.status} />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              {r.id} · {r.department} · {r.project} · {r.resourceSource === "external" ? "External" : "Internal"}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Qty {r.quantity} · {r.team} · {new Date(r.createdAt).toLocaleDateString()}
              {showPriority && r.priority ? ` · ${cap(r.priority)} priority` : ""}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
