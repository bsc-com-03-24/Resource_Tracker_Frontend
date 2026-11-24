"use client";

import Link from "next/link";
import { ReactNode, useEffect, useMemo, useState } from "react";
import type { ResourceRequest } from "@/types/request";
import { getRequests } from "@/lib/requestsApi";
import StatsCards from "./StatsCards";
import RequestFilters from "./RequestFilters";
import OverviewFilters, { OverviewFilterState, defaultOverviewFilters } from "./OverviewFilters";
import RequestList from "./RequestList";
import PageSkeleton from "@/components/ui/PageSkeleton";

const REQUESTS_PER_PAGE = 20;

interface Props {
  title: string;
  description?: string;
  /** Each request opens at `${basePath}/${id}` */
  basePath: string;
  /** Limit to one department (Department Manager). Leave out for everything. */
  department?: string;
  initialStatus?: string;
  /** "basic" = search, status, sort. "advanced" = also priority, team, department, dates. */
  filters?: "basic" | "advanced";
  /** Dashboard style: stats and the 5 latest requests, no filters */
  compact?: boolean;
  showPriority?: boolean;
  showSummary?: boolean;
  dashboardSummary?: boolean;
  showDateFilters?: boolean;
  tableView?: boolean;
  filterLayout?: "grid" | "row";
  action?: ReactNode;
}

export default function RequestHistory({
  title,
  description,
  basePath,
  department,
  initialStatus = "all",
  filters = "advanced",
  compact = false,
  showPriority = false,
  showSummary = true,
  dashboardSummary = false,
  showDateFilters = true,
  tableView = false,
  filterLayout = "grid",
  action,
}: Props) {
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(0);
  const [f, setF] = useState<OverviewFilterState>({ ...defaultOverviewFilters, status: initialStatus });

  useEffect(() => {
    let cancelled = false;
    getRequests({
      search: f.search || undefined,
      from: f.from || undefined,
      to: f.to || undefined,
      sort: "createdAt",
      direction: f.sort === "oldest" ? "asc" : "desc",
      page: 0,
      size: 100,
    })
      .then((data) => {
        if (!cancelled) setRequests(data);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Failed to load requests. Please try again."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey, f.search, f.from, f.to, f.sort]);

  function retry() {
    setLoading(true);
    setLoadError(null);
    setReloadKey((k) => k + 1);
  }

  // Everything this role is allowed to see
  const scope = useMemo(
    // The API scopes rows to the caller. ResourceRequestResponseDto omits
    // department/team IDs, so re-filtering by display fields would drop rows.
    () => requests,
    [requests]
  );

  const teams = useMemo(() => Array.from(new Set(scope.map((r) => r.team).filter(Boolean))).sort(), [scope]);

  const filtered = useMemo(() => {
    const q = f.search.trim().toLowerCase();
    const list = scope.filter((r) => {
      if (f.status !== "all" && r.status !== f.status) return false;
      if (f.priority === "unset") {
        if (r.priority) return false;
      } else if (f.priority !== "all" && r.priority !== f.priority) {
        return false;
      }
      if (f.team !== "all" && r.team !== f.team) return false;
      if (f.department !== "all" && r.department !== f.department) return false;
      if (f.from && r.date < f.from) return false;
      if (f.to && r.date > f.to) return false;
      if (!q) return true;
      return [r.id, r.itemDescription, r.vendor, r.department, r.project, r.team, r.requester]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    list.sort((a, b) =>
      f.sort === "oldest"
        ? +new Date(a.createdAt) - +new Date(b.createdAt)
        : +new Date(b.createdAt) - +new Date(a.createdAt)
    );
    return list;
  }, [scope, f]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / REQUESTS_PER_PAGE));
  const currentPage = Math.min(page, totalPages - 1);
  const visibleRequests = filtered.slice(
    currentPage * REQUESTS_PER_PAGE,
    (currentPage + 1) * REQUESTS_PER_PAGE
  );

  const recent = useMemo(
    () => [...scope].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 5),
    [scope]
  );

  const hrefFor = (r: ResourceRequest) => `${basePath}/${r.id}`;
  const subtitle = description ?? department;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
        </div>
        {action}
      </header>

      {loading && <PageSkeleton contentOnly />}

      {loadError && (
        <div className="flex items-center justify-between rounded-md bg-red-50 p-4 text-sm text-red-700">
          <span>{loadError}</span>
          <button onClick={retry} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !loadError && (
        <>
          {showSummary && (
            <StatsCards
              requests={scope}
              dashboardStyle={dashboardSummary}
            />
          )}

          {compact ? (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-medium">Recent requests</h2>
                <Link href={basePath} className="text-sm text-teal-950 underline">
                  View all requests
                </Link>
              </div>
              <RequestList
                requests={recent}
                hrefFor={hrefFor}
                showPriority={showPriority}
                emptyMessage="No requests yet."
              />
            </section>
          ) : (
            <section className="space-y-6">
              <div className="rounded-xl border border-white bg-white p-4 shadow-sm">
                {filters === "basic" ? (
                  <RequestFilters
                    filters={{ search: f.search, status: f.status, sort: f.sort }}
                    onChange={(next) => {
                      setF((current) => ({ ...current, ...next }));
                      setPage(0);
                      setLoading(true);
                      setLoadError(null);
                    }}
                  />
                ) : (
                  <OverviewFilters
                    filters={f}
                    onChange={(next) => {
                      setF(next);
                      setPage(0);
                      setLoading(true);
                      setLoadError(null);
                    }}
                    teams={teams}
                    showDepartment={!department}
                    showDateFilters={showDateFilters}
                    layout={filterLayout}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-500">
                <p>
                  Showing {filtered.length === 0 ? 0 : currentPage * REQUESTS_PER_PAGE + 1}
                  –{Math.min((currentPage + 1) * REQUESTS_PER_PAGE, filtered.length)} of {filtered.length} requests
                </p>
                <nav aria-label="Request pages" className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 0}
                    onClick={() => setPage(currentPage - 1)}
                    className="rounded border border-gray-300 px-3 py-1.5 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span aria-live="polite">
                    Page {currentPage + 1} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages - 1}
                    onClick={() => setPage(currentPage + 1)}
                    className="rounded border border-gray-300 px-3 py-1.5 disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              </div>
              <RequestList
                requests={visibleRequests}
                hrefFor={hrefFor}
                showPriority={showPriority}
                tableView={tableView}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}
