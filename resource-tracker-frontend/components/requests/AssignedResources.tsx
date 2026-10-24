"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ResourceRequest } from "@/types/request";
import { getRequests } from "@/lib/requestsApi";

function usage(r: ResourceRequest): string {
  if (!r.resourceReturn) return "In use";
  return r.resourceReturn.confirmedAt ? "Returned" : "Return submitted";
}

// Resources that were approved and assigned to the requesting team
export default function AssignedResources() {
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getRequests()
      .then((data) => {
        if (!cancelled) setRequests(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Failed to load resources. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const assigned = requests.filter((r) => r.assignment);

  return (
    <div className="space-y-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Team Resources</h1>
        <p className="text-sm text-gray-500">Resources that were approved and assigned to your teams.</p>
      </header>

      {loading && <p className="text-sm text-gray-500">Loading resources...</p>}

      {loadError && (
        <div className="flex items-center justify-between rounded-md bg-red-50 p-4 text-sm text-red-700">
          <span>{loadError}</span>
          <button
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setReloadKey((k) => k + 1);
            }}
            className="underline"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !loadError &&
        (assigned.length === 0 ? (
          <p className="rounded-xl border border-white bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
            No resources have been assigned yet. They appear here once a request is approved.
          </p>
        ) : (
          <ul className="space-y-5">
            {assigned.map((r) => (
              <li key={r.id} className="rounded-xl border border-white bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-base font-medium">{r.itemDescription}</p>
                    <p className="text-sm text-gray-500">
                      {r.assignment!.quantity} assigned to {r.assignment!.team} · {r.assignment!.department}
                    </p>
                    <p className="text-sm text-gray-500">
                      Assigned {new Date(r.assignment!.assignedAt).toLocaleDateString()} · {r.id}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-teal-800">
                    {usage(r)}
                  </span>
                </div>
                <Link
                  href={`/team-lead/requests/${r.id}`}
                  className="mt-3 inline-block text-sm text-teal-950 underline"
                >
                  View request{r.resourceReturn ? "" : " or return it"}
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
