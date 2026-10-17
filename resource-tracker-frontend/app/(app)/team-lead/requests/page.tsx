"use client";

import { useEffect, useMemo, useState } from "react";
import { RequestInput, ResourceRequest, ReturnInput } from "@/types/request";
import {
  cancelRequest,
  createRequest,
  getRequests,
  respondToQuery,
  returnResource,
  updateRequest,
} from "@/lib/requestsApi";
import StatsCards from "@/components/requests/StatsCards";
import RequestFilters, { Filters, defaultFilters } from "@/components/requests/RequestFilters";
import RequestList from "@/components/requests/RequestList";
import RequestForm from "@/components/requests/RequestForm";
import RequestDetails from "@/components/requests/RequestDetails";
import ReturnResource from "@/components/requests/ReturnResource";

type Mode = "view" | "create" | "edit";

// TODO: replace with the logged-in user's department and team once auth exists
const currentUser = { department: "Engineering", team: "Development Team" };

export default function RequestsPage() {
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("view");

  async function load() {
    setLoading(true);
    setLoadError(null);
    try {
      setRequests(await getRequests());
    } catch {
      setLoadError("Failed to load requests. Please try again.");
    } finally {
      setLoading(false);
    }
  }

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
  }, []);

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

  // These throw on failure so the form can show its own error message
  async function handleCreate(input: RequestInput) {
    const created = await createRequest(input);
    setRequests((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setMode("view");
  }

  async function handleEdit(input: RequestInput) {
    if (!selected) return;
    replace(await updateRequest(selected.id, input));
    setMode("view");
  }

  async function handleRespond(message: string) {
    if (!selected) return;
    replace(await respondToQuery(selected.id, message));
  }

  async function handleCancelRequest() {
    if (!selected || !confirm("Cancel this request?")) return;
    setActionError(null);
    try {
      replace(await cancelRequest(selected.id));
    } catch {
      setActionError("Failed to cancel the request. Please try again.");
    }
  }

  async function handleReturn(input: ReturnInput) {
    if (!selected) return;
    replace(await returnResource(selected.id, input));
  }

  const formOpen = mode === "create" || (mode === "edit" && selected);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">
          {mode === "create" ? "New Request" : mode === "edit" ? "Edit Request" : "My Requests"}
        </h1>
        {!formOpen && (
          <button
            onClick={() => {
              setSelectedId(null);
              setMode("create");
              setActionError(null);
            }}
            className="rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900"
          >
            + New request
          </button>
        )}
      </div>

      {loading && <p className="text-sm text-gray-500">Loading requests...</p>}

      {loadError && (
        <div className="flex items-center justify-between rounded-md bg-red-50 p-3 text-sm text-red-700">
          <span>{loadError}</span>
          <button onClick={load} className="underline">
            Retry
          </button>
        </div>
      )}

      {/* Create and edit use the full-width form from the prototype */}
      {!loading && !loadError && mode === "create" && (
        <RequestForm
          initial={currentUser}
          submitLabel="Submit Request"
          onSubmit={handleCreate}
          onCancel={() => setMode("view")}
        />
      )}

      {!loading && !loadError && mode === "edit" && selected && (
        <RequestForm
          key={selected.id}
          initial={{
            itemDescription: selected.itemDescription,
            vendor: selected.vendor,
            department: selected.department,
            project: selected.project,
            team: selected.team,
            quantity: selected.quantity,
            date: selected.date,
          }}
          submitLabel="Resubmit for Review"
          onSubmit={handleEdit}
          onCancel={() => setMode("view")}
        />
      )}

      {!loading && !loadError && !formOpen && (
        <>
          <StatsCards requests={requests} />

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <RequestFilters filters={filters} onChange={setFilters} />
              <p className="text-sm text-gray-500">
                Showing {filtered.length} of {requests.length} requests
              </p>
              <RequestList
                requests={filtered}
                selectedId={selectedId}
                onSelect={(id) => {
                  setSelectedId(id);
                  setMode("view");
                  setActionError(null);
                }}
              />
            </section>

            <section className="space-y-3">
              {actionError && (
                <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{actionError}</p>
              )}

              {selected ? (
                <RequestDetails
                  key={selected.id}
                  request={selected}
                  onEdit={() => setMode("edit")}
                  onCancelRequest={handleCancelRequest}
                  onRespond={handleRespond}
                  footer={<ReturnResource key={selected.id} request={selected} onReturn={handleReturn} />}
                />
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
