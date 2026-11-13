"use client";

import { useEffect, useState } from "react";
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

  useEffect(() => {
    let cancelled = false;
    getRequests().then(async (requests) => ({ requests, issueLists: await Promise.all(requests.map((request) => getRequestIssues(request.id))) }))
      .then(({ requests, issueLists }) => {
        if (cancelled) return;
        const allIssues = issueLists.flat();
        const visible = new Set(requests.map((request) => Number(request.id)));
        setEntries(allIssues.filter((issue) => visible.has(issue.requestId)).flatMap((issue) => issue.returns.map((returned) => ({ issue, returned }))));
      })
      .catch((error: unknown) => { if (!cancelled) setLoadError(error instanceof Error ? error.message : "Failed to load issue returns."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [reloadKey]);

  async function verify(entry: QueueEntry) {
    setBusyId(entry.returned.returnId);
    setActionError(null);
    try {
      await verifyStockReturn(String(entry.issue.requestId), {
        action: "VERIFY_RETURN", issueId: entry.issue.issueId,
        returnId: entry.returned.returnId, condition, quantity: entry.returned.quantity,
      });
      setLoading(true);
      setReloadKey((key) => key + 1);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to verify the return.");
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

  return <div className="space-y-10">
    <h1 className="text-2xl font-semibold">Receiving</h1>
    {department && <p className="text-sm text-gray-500">Returns visible to the {department} department manager.</p>}
    {loading && <p className="text-sm text-gray-500">Loading returns…</p>}
    {loadError && <div role="alert" className="flex items-center justify-between rounded-md bg-red-50 p-3 text-sm text-red-700"><span>{loadError}</span><button onClick={() => { setLoading(true); setLoadError(null); setReloadKey((key) => key + 1); }} className="underline">Retry</button></div>}
    {actionError && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}
    {!loading && !loadError && <>
      <section className="space-y-3"><h2 className="text-lg font-medium">Waiting for confirmation ({pending.length})</h2>{pending.length ? <ul className="space-y-3">{pending.map((entry) => <Card key={entry.returned.returnId} entry={entry} canVerify />)}</ul> : <p className="text-sm text-gray-500">No returns are waiting.</p>}</section>
      <section className="space-y-3"><h2 className="text-lg font-medium">Reviewed ({completed.length})</h2>{completed.length ? <ul className="space-y-3">{completed.map((entry) => <Card key={entry.returned.returnId} entry={entry} canVerify={false} />)}</ul> : <p className="text-sm text-gray-500">Nothing reviewed yet.</p>}</section>
    </>}
  </div>;
}
