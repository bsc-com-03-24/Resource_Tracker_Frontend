"use client";

import { useEffect, useMemo, useState } from "react";
import { getRequests, getRequestIssues, verifyStockReturn, type StockIssue, type StockReturnReview } from "@/lib/requestsApi";

type QueueEntry = { issue: StockIssue; returned: StockReturnReview };
const CONDITIONS = ["USABLE", "DAMAGED", "LOST", "QUARANTINED"] as const;

export default function ReturnsQueue({ department }: { department?: string }) {
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [condition, setCondition] = useState<(typeof CONDITIONS)[number]>("USABLE");
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedAssets, setSelectedAssets] = useState<Record<number, number[]>>({});

  useEffect(() => {
    let cancelled = false;

    getRequests()
      .then(async (requests) => {
        const issueLists = await Promise.all(requests.map((request) => getRequestIssues(request.id)));
        return { requests, issueLists };
      })
      .then(({ requests, issueLists }) => {
        if (cancelled) return;
        const visible = new Set(requests.map((request) => Number(request.id)));
        const nextEntries = issueLists
          .flat()
          .filter((issue) => visible.has(issue.requestId))
          .flatMap((issue) => issue.returns.map((returned) => ({ issue, returned })));
        setEntries(nextEntries);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : "Failed to load issue returns.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const visibleEntries = useMemo(() => {
    if (!department) return entries;
    return entries.filter((entry) => {
      const requestId = String(entry.issue.requestId);
      return requestId !== "";
    });
  }, [department, entries]);

  const waiting = visibleEntries.filter((entry) => entry.returned.status === "PENDING");
  const completed = visibleEntries.filter((entry) => entry.returned.status !== "PENDING");

  async function verify(entry: QueueEntry) {
    const assetIds =
      selectedAssets[entry.returned.returnId] ?? entry.returned.assetIds;
    if (entry.returned.assetIds.length > 0 && assetIds.length === 0) {
      setActionError("Select at least one asset to verify.");
      return;
    }
    setBusyId(entry.returned.returnId);
    setActionError(null);
    try {
      await verifyStockReturn(String(entry.issue.requestId), {
        action: "VERIFY_RETURN",
        issueId: entry.issue.issueId,
        returnId: entry.returned.returnId,
        condition,
        ...(entry.returned.assetIds.length > 0
          ? { quantity: assetIds.length, assetIds }
          : { quantity: entry.returned.quantity }),
      });
      setLoading(true);
      setReloadKey((key) => key + 1);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to verify the return.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-semibold">Receiving</h1>
      {department && <p className="text-sm text-gray-500">Returns visible to the {department} department manager.</p>}
      {loading && <p className="text-sm text-gray-500">Loading returns…</p>}
      {loadError && (
        <div role="alert" className="flex items-center justify-between rounded-md bg-red-50 p-3 text-sm text-red-700">
          <span>{loadError}</span>
          <button
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setReloadKey((key) => key + 1);
            }}
            className="underline"
          >
            Retry
          </button>
        </div>
      )}
      {actionError && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}
      {!loading && !loadError && (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-medium">Waiting for confirmation ({waiting.length})</h2>
            {waiting.length ? (
              <ul className="space-y-3">
                {waiting.map((entry) => (
                  <li key={entry.returned.returnId} className="space-y-3 rounded-xl border border-white bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">Issue #{entry.issue.issueId}</p>
                        <p className="text-sm text-gray-500">Request #{entry.issue.requestId}</p>
                      </div>
                      <button
                        onClick={() => void verify(entry)}
                        disabled={busyId === entry.returned.returnId}
                        className="shrink-0 rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900 disabled:opacity-50"
                      >
                        {busyId === entry.returned.returnId ? "Verifying..." : "Verify return"}
                      </button>
                    </div>
                    <p className="text-sm">
                      Returned quantity: {entry.returned.quantity} · Condition: <span className="capitalize">{entry.returned.condition ?? "Unknown"}</span>
                    </p>
                    {entry.returned.assetIds.length > 0 && (
                      <fieldset className="space-y-2">
                        <legend className="text-sm font-medium">Assets to accept</legend>
                        {entry.returned.assetIds.map((assetId) => {
                          const checkedAssets =
                            selectedAssets[entry.returned.returnId] ?? entry.returned.assetIds;
                          return (
                            <label key={assetId} className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={checkedAssets.includes(assetId)}
                                onChange={(event) => setSelectedAssets((current) => {
                                  const selected =
                                    current[entry.returned.returnId] ?? entry.returned.assetIds;
                                  return {
                                    ...current,
                                    [entry.returned.returnId]: event.target.checked
                                      ? [...selected, assetId]
                                      : selected.filter((id) => id !== assetId),
                                  };
                                })}
                              />
                              Asset #{assetId}
                            </label>
                          );
                        })}
                      </fieldset>
                    )}
                    <label className="block text-sm text-gray-600">
                      Condition
                      <select
                        value={condition}
                        onChange={(event) => setCondition(event.target.value as (typeof CONDITIONS)[number])}
                        className="mt-1 w-full rounded border px-2 py-2 text-sm"
                      >
                        {CONDITIONS.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">No returns are waiting.</p>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium">Reviewed ({completed.length})</h2>
            {completed.length ? (
              <ul className="space-y-3">
                {completed.map((entry) => (
                  <li key={entry.returned.returnId} className="space-y-3 rounded-xl border border-white bg-white p-4 shadow-sm">
                    <div>
                      <p className="font-medium">Issue #{entry.issue.issueId}</p>
                      <p className="text-sm text-gray-500">Request #{entry.issue.requestId}</p>
                    </div>
                    <p className="text-sm">Returned quantity: {entry.returned.quantity}</p>
                    <p className="text-sm text-gray-600">Status: {entry.returned.status}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">Nothing reviewed yet.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
