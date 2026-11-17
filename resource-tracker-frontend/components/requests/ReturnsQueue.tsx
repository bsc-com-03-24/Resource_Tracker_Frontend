"use client";

import { useEffect, useState } from "react";
import { getTeams as fetchTeams } from "@/app/api/teamsApi";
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
    Promise.all([
      getRequests(),
      department ? fetchTeams({ page: 0, size: 100 }) : Promise.resolve(null),
    ])
      .then(async ([requests, teamPage]) => ({
        requests,
        departmentTeamIds: department && teamPage
          ? new Set(teamPage.content.filter((team) => team.department?.name === department).map((team) => team.id))
          : null,
        issueLists: await Promise.all(requests.map((request) => getRequestIssues(request.id))),
      }))
      .then(({ requests, departmentTeamIds, issueLists }) => {
        if (cancelled) return;
        const allIssues = issueLists.flat();
        const visibleIssues = departmentTeamIds
          ? allIssues.filter((issue) => departmentTeamIds.has(issue.teamId))
          : allIssues;
        setEntries(visibleIssues.flatMap((issue) => issue.returns.map((returned) => ({ issue, returned }))));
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

  const pending = entries.filter(({ returned }) => returned.status === "PENDING");
  const reviewed = entries.filter(({ returned }) => returned.status !== "PENDING");

  function ReturnCard({ entry, canVerify }: { entry: QueueEntry; canVerify: boolean }) {
    const { issue, returned } = entry;
    return (
      <li className="space-y-3 rounded-xl border border-white bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-medium">Request {issue.requestNumber || issue.requestId}</p>
            <p className="text-sm text-gray-500">{issue.teamName} · Issue {issue.issueId}</p>
          </div>
          <span className="text-sm text-gray-600">{returned.status}</span>
        </div>
        <p className="text-sm">{returned.quantity} returned from an issue of {issue.quantity}</p>
        {canVerify && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm" htmlFor={`condition-${returned.returnId}`}>Condition</label>
            <select
              id={`condition-${returned.returnId}`}
              value={condition}
              onChange={(event) => setCondition(event.target.value as (typeof CONDITIONS)[number])}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              {CONDITIONS.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <button
              type="button"
              onClick={() => void verify(entry)}
              disabled={busyId === returned.returnId}
              className="rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900 disabled:opacity-50"
            >
              {busyId === returned.returnId ? "Verifying..." : "Verify return"}
            </button>
          </div>
        )}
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
      <section className="space-y-3"><h2 className="text-lg font-medium">Waiting for verification ({pending.length})</h2>{pending.length ? <ul className="space-y-3">{pending.map((entry) => <ReturnCard key={entry.returned.returnId} entry={entry} canVerify />)}</ul> : <p className="text-sm text-gray-500">No returns are waiting.</p>}</section>
      <section className="space-y-3"><h2 className="text-lg font-medium">Reviewed ({reviewed.length})</h2>{reviewed.length ? <ul className="space-y-3">{reviewed.map((entry) => <ReturnCard key={entry.returned.returnId} entry={entry} canVerify={false} />)}</ul> : <p className="text-sm text-gray-500">Nothing reviewed yet.</p>}</section>
    </>}
  </div>;
}
