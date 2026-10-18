"use client";

import { useEffect, useMemo, useState } from "react";
import type { ResourceRequest } from "@/types/request";
import { getRequests } from "@/lib/requestsApi";
import StatsCards from "./StatsCards";
import RequestList from "./RequestList";
import RequestDetails from "./RequestDetails";
import OverviewFilters, { OverviewFilterState, defaultOverviewFilters } from "./OverviewFilters";

interface Props {
  title: string;
  /** Limit the view to one department (Department Manager). Leave out to see all (Managing Director). */
  department?: string;
}

// Read-only view of many requests, with filters
export default function RequestsOverview({ title, department }: Props) {
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [filters, setFilters] = useState<OverviewFilterState>(defaultOverviewFilters);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getRequests()
      .then((data) => {
        if (!cancelled) setRequests(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Failed to load requests. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function retry() {
    setLoading(true);
    setLoadError(null);
    setReloadKey((k) => k + 1);
  }

  // Everything this role is allowed to see
  const scope = useMemo(
    () => (department ? requests.filter((r) => r.department === department) : requests),
    [requests, department]
  );

  const teams = useMemo(() => Array.from(new Set(scope.map((r) => r.team))).sort(), [scope]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const list = scope.filter((r) => {
      if (filters.status !== "all" && r.status !== filters.status) return false;
      if (filters.priority === "unset") {
        if (r.priority) return false;
      } else if (filters.priority !== "all" && r.priority !== filters.priority) {
        return false;
      }
      if (filters.team !== "all" && r.team !== filters.team) return false;
      if (filters.department !== "all" && r.department !== filters.department) return false;
      if (filters.from && r.date < filters.from) return false;
      if (filters.to && r.date > filters.to) return false;
      if (!q) return true;
      return [r.id, r.itemDescription, r.vendor, r.department, r.project, r.team, r.requester]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    list.sort((a, b) =>
      filters.sort === "oldest"
        ? +new Date(a.createdAt) - +new Date(b.createdAt)
        : +new Date(b.createdAt) - +new Date(a.createdAt)
    );
    return list;
  }, [scope, filters]);

  const selected = scope.find((r) => r.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {department && <p className="text-sm text-gray-500">{department}</p>}
      </div>

      {loading && <p className="text-sm text-gray-500">Loading requests...</p>}

      {loadError && (
        <div className="flex items-center justify-between rounded-md bg-red-50 p-3 text-sm text-red-700">
          <span>{loadError}</span>
          <button onClick={retry} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !loadError && (
        <>
          <StatsCards requests={scope} />

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <OverviewFilters
                filters={filters}
                onChange={setFilters}
                teams={teams}
                showDepartment={!department}
              />
              <p className="text-sm text-gray-500">
                Showing {filtered.length} of {scope.length} requests
              </p>
              <RequestList requests={filtered} selectedId={selectedId} onSelect={setSelectedId} />
            </section>

            <section>
              {selected ? (
                <RequestDetails key={selected.id} request={selected} />
              ) : (
                <p className="rounded-lg border bg-white p-6 text-center text-sm text-gray-500 border-white shadow-sm">
                  Select a request to see its details.
                </p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
