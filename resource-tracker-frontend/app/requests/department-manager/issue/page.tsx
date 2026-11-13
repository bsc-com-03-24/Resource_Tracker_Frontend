"use client";

import { useCallback, useEffect, useState } from "react";
import RoleGate, { Message } from "@/components/requests/RoleGate";
import { createStockIssue, getRequest, getRequestIssues, getRequests, type StockIssue } from "@/lib/requestsApi";
import type { ResourceRequest } from "@/types/request";

type IssueLine = NonNullable<ResourceRequest["approvedLineItems"]>[number];
type QueueEntry = { request: ResourceRequest; issues: StockIssue[] };

function issuedQuantity(issues: StockIssue[], lineItemId: number) {
  return issues.filter((issue) => issue.lineItemId === lineItemId).reduce((sum, issue) => sum + issue.quantity, 0);
}

function IssueQueue() {
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const approved = await getRequests({ status: "approved", size: 100 });
      const checked = await Promise.all(approved.filter((request) => request.status === "approved").map(async (request) => {
        const [freshRequest, issues] = await Promise.all([getRequest(request.id), getRequestIssues(request.id)]);
        return { request: freshRequest ?? request, issues };
      }));
      const waiting = checked.filter(({ request, issues }) => {
        const lines = request.approvedLineItems ?? [];
        return lines.length > 0 && lines.some((line) => line.lineItemId == null || issuedQuantity(issues, line.lineItemId) < line.quantity);
      });
      setEntries(waiting);
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : "Unable to load requests waiting to be issued.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);

  const issueRequest = async (entry: QueueEntry) => {
    const { request } = entry;
    if (busyId || request.status !== "approved") return;
    const lines = request.approvedLineItems ?? [];
    if (!lines.length || lines.some((line) => line.lineItemId == null || !Number.isInteger(line.quantity) || line.quantity <= 0)) {
      setMessages((prior) => ({ ...prior, [request.id]: "This approved request has missing or invalid line item information. Please contact an administrator." }));
      return;
    }
    setBusyId(request.id);
    setMessages((prior) => ({ ...prior, [request.id]: "" }));
    const successful: IssueLine[] = [];
    const failed: Array<{ line: IssueLine; reason: string }> = [];
    try {
      // Reconcile immediately before writing, including after prior uncertain network outcomes.
      const issues = await getRequestIssues(request.id);
      for (const line of lines) {
        const lineId = line.lineItemId as number;
        const already = issuedQuantity(issues, lineId);
        const remaining = line.quantity - already;
        if (remaining <= 0) { successful.push(line); continue; }
        try {
          await createStockIssue(request.id, { lineItemId: lineId, quantity: remaining });
          successful.push(line);
        } catch (cause) {
          // The POST may have succeeded despite a lost/error response. Reconcile before deciding what remains.
          try {
            const reconciled = await getRequestIssues(request.id);
            if (issuedQuantity(reconciled, lineId) >= line.quantity) successful.push(line);
            else failed.push({ line, reason: cause instanceof Error ? cause.message : "Issuing failed; the issue record could not confirm success." });
          } catch {
            failed.push({ line, reason: "Issuing outcome is uncertain because issue history could not be checked. Retry will reconcile before submitting." });
          }
        }
      }
      if (failed.length) {
        const succeededNames = successful.map((line) => line.name).join(", ") || "none";
        const failedNames = failed.map(({ line, reason }) => `${line.name} (${reason})`).join("; ");
        setMessages((prior) => ({ ...prior, [request.id]: `Partial issue. Successfully issued: ${succeededNames}. Not confirmed: ${failedNames}. Retry will check issue records and submit only remaining quantities.` }));
        await load();
      } else {
        setMessages((prior) => ({ ...prior, [request.id]: "All approved line items have been issued successfully." }));
        await load();
      }
    } catch (cause) {
      setMessages((prior) => ({ ...prior, [request.id]: cause instanceof Error ? cause.message : "Unable to reconcile issue records. No issuing calls were made." }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header><h1 className="text-2xl font-semibold">Issue Resource Request</h1><p className="mt-1 text-sm text-gray-600">Approved requests with line items that still need to be issued.</p></header>
      {loading && <p className="text-sm text-gray-600">Loading approved requests…</p>}
      {loadError && <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800"><p>{loadError}</p><button className="mt-2 underline" onClick={() => { setLoading(true); void load(); }}>Retry</button></div>}
      {!loading && !loadError && entries.length === 0 && <Message>There are no approved requests waiting to be issued.</Message>}
      {!loading && !loadError && entries.map(({ request, issues }) => (
        <article key={request.id} className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-lg font-semibold">{request.itemDescription || "Resource request"}</h2><p className="text-sm text-stone-600">{request.team || request.department || "Requesting team"}</p></div><span className="text-sm font-medium text-teal-900">Approved</span></div>
          {request.requiredDate && <p className="mt-3 text-sm">Required by {request.requiredDate}</p>}
          <h3 className="mt-5 text-sm font-semibold">Approved items</h3>
          <ul className="mt-2 divide-y divide-stone-100">{(request.approvedLineItems ?? []).map((item, index) => <li key={item.lineItemId ?? index} className="flex justify-between gap-3 py-2 text-sm"><span>{item.name}</span><span className="font-medium">{item.quantity}{item.lineItemId != null && issuedQuantity(issues, item.lineItemId) > 0 ? ` · ${Math.min(item.quantity, issuedQuantity(issues, item.lineItemId))} issued` : ""}</span></li>)}</ul>
          <button onClick={() => void issueRequest({ request, issues })} disabled={busyId !== null || request.status !== "approved"} className="mt-5 rounded-lg bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600">{busyId === request.id ? "Issuing…" : "Issue Resource Request"}</button>
          {messages[request.id] && <p role="status" className="mt-3 text-sm text-stone-700">{messages[request.id]}</p>}
        </article>
      ))}
    </div>
  );
}

export default function DepartmentManagerIssuePage() {
  return <RoleGate allow="department_manager">{() => <IssueQueue />}</RoleGate>;
}
