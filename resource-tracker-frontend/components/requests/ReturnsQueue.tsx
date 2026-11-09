"use client";

import { useEffect, useState } from "react";
import type { ResourceRequest } from "@/types/request";
import { confirmReturn, getRequests } from "@/lib/requestsApi";

// Department Managers confirm resources that Team Leads have returned
export default function ReturnsQueue({ department }: { department?: string }) {
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getRequests()
      .then((data) => {
        if (!cancelled) setRequests(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Failed to load returns. Please try again.");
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

  async function confirm(id: string) {
    setBusyId(id);
    setActionError(null);
    try {
      const updated = await confirmReturn(id);
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Failed to confirm the return.");
    } finally {
      setBusyId(null);
    }
  }

  const departmentRequests = department
    ? requests.filter((request) => request.department === department)
    : requests;
  const waiting = departmentRequests.filter(
    (r) => r.resourceReturn && !r.resourceReturn.confirmedAt
  );
  const confirmed = departmentRequests.filter((r) => r.resourceReturn?.confirmedAt);

  function Card({ r, action }: { r: ResourceRequest; action: boolean }) {
    const ret = r.resourceReturn!;
    return (
      <li className="space-y-3 rounded-xl border border-white bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium">{r.itemDescription}</p>
            <p className="text-sm text-gray-500">
              {r.id} · {r.department} · {r.team}
            </p>
          </div>
          {action && (
            <button
              onClick={() => confirm(r.id)}
              disabled={busyId === r.id}
              className="shrink-0 rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900 disabled:opacity-50"
            >
              {busyId === r.id ? "Confirming..." : "Confirm receipt"}
            </button>
          )}
        </div>
        <p className="text-sm">
          {ret.quantityReturned} of {r.quantity} returned · condition:{" "}
          <span className="capitalize">{ret.condition}</span>
        </p>
        {ret.remarks && <p className="text-sm text-gray-600">{ret.remarks}</p>}
        <p className="text-xs text-gray-500">
          Returned by {ret.returnedBy} on {new Date(ret.returnedAt).toLocaleString()}
          {ret.confirmedAt &&
            ` · Confirmed by ${ret.confirmedBy} on ${new Date(ret.confirmedAt).toLocaleString()}`}
        </p>
      </li>
    );
  }

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-semibold">Receiving</h1>

      {loading && <p className="text-sm text-gray-500">Loading returns...</p>}

      {loadError && (
        <div className="flex items-center justify-between rounded-md bg-red-50 p-3 text-sm text-red-700">
          <span>{loadError}</span>
          <button onClick={retry} className="underline">
            Retry
          </button>
        </div>
      )}

      {actionError && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}

      {!loading && !loadError && (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-medium">Waiting for confirmation ({waiting.length})</h2>
            {waiting.length === 0 ? (
              <p className="text-sm text-gray-500">No returns are waiting.</p>
            ) : (
              <ul className="space-y-3">
                {waiting.map((r) => (
                  <Card key={r.id} r={r} action />
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium">Confirmed ({confirmed.length})</h2>
            {confirmed.length === 0 ? (
              <p className="text-sm text-gray-500">Nothing confirmed yet.</p>
            ) : (
              <ul className="space-y-3">
                {confirmed.map((r) => (
                  <Card key={r.id} r={r} action={false} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
