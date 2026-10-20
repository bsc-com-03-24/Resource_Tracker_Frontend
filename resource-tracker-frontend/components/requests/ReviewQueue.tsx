"use client";

import { useEffect, useMemo, useState } from "react";
import type { ResourceRequest } from "@/types/request";
import {
  approveRequest,
  getRequests,
  queryRequest,
  rejectRequest,
  setPriority,
  startReview,
} from "@/lib/requestsApi";
import StatsCards from "./StatsCards";
import RequestFilters, { Filters, defaultFilters } from "./RequestFilters";
import RequestList from "./RequestList";
import RequestDetails from "./RequestDetails";
import ReviewActions from "./ReviewActions";

interface Props {
  title: string;
  /** Status filter selected when the page opens: "all", "pending", ... */
  initialStatus?: string;
}

export default function ReviewQueue({ title, initialStatus = "all" }: Props) {
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [filters, setFilters] = useState<Filters>({ ...defaultFilters, status: initialStatus });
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

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const list = requests.filter((r) => {
      if (filters.status !== "all" && r.status !== filters.status) return false;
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
  }, [requests, filters]);

  const selected = requests.find((r) => r.id === selectedId) ?? null;

  function replace(updated: ResourceRequest) {
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{title}</h1>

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
          <StatsCards requests={requests} />

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <RequestFilters filters={filters} onChange={setFilters} />
              <p className="text-sm text-gray-500">
                Showing {filtered.length} of {requests.length} requests
              </p>
              <RequestList requests={filtered} selectedId={selectedId} onSelect={setSelectedId} />
            </section>

            <section>
              {selected ? (
                <RequestDetails
                  key={selected.id}
                  request={selected}
                  footer={
                    <ReviewActions
                      key={selected.id}
                      request={selected}
                      onStartReview={async () => replace(await startReview(selected.id))}
                      onSetPriority={async (p) => replace(await setPriority(selected.id, p))}
                      onApprove={async () => replace(await approveRequest(selected.id))}
                      onReject={async (reason) => replace(await rejectRequest(selected.id, reason))}
                      onQuery={async (message) => replace(await queryRequest(selected.id, message))}
                    />
                  }
                />
              ) : (
                <p className="rounded-lg border bg-white p-6 text-center text-sm text-gray-500 border-white shadow-sm">
                  Select a request to review it.
                </p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
