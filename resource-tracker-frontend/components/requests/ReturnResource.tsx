"use client";

import { useState } from "react";
import type { ResourceRequest, ReturnInput } from "@/types/request";
import { getRequestIssues, type StockIssue } from "@/lib/requestsApi";

const control =
  "w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-950";

interface Props {
  request: ResourceRequest;
  onReturn: (input: ReturnInput) => Promise<void>;
}

// Team Lead returns an approved resource. Shown only when a return is possible.
export default function ReturnResource({ request: r, onReturn }: Props) {
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(String(r.quantity));
  const [issues, setIssues] = useState<StockIssue[]>([]);
  const [issueId, setIssueId] = useState<number | null>(null);
  const [assetIds, setAssetIds] = useState<number[]>([]);
  const [loadingIssues, setLoadingIssues] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [remarks, setRemarks] = useState("");
  const [qtyError, setQtyError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const issue = issues.find((item) => item.issueId === issueId);
  const alreadyReturnedAssetIds = new Set(
    issue?.returns.flatMap((returned) => returned.assetIds) ?? [],
  );
  const returnableAssetIds = (issue?.assetIds ?? []).filter(
    (assetId) => !alreadyReturnedAssetIds.has(assetId),
  );
  const isIndividual = Boolean(issue?.assetIds.length);
  const returnLimit = issue?.outstandingQuantity ?? 0;

  if (!["approved", "partially_approved", "completed"].includes(r.status) || r.resourceReturn) {
    return null;
  }

  async function openReturnForm() {
    setOpen(true);
    setLoadingIssues(true);
    setIssueError(null);
    try {
      const returnableIssues = (await getRequestIssues(r.id)).filter(
        (item) => item.outstandingQuantity > 0,
      );
      setIssues(returnableIssues);
      setIssueId(returnableIssues[0]?.issueId ?? null);
      setAssetIds([]);
      setQuantity(String(returnableIssues[0]?.outstandingQuantity ?? 1));
    } catch (error) {
      setIssueError(error instanceof Error ? error.message : "Unable to load issued resources.");
    } finally {
      setLoadingIssues(false);
    }
  }

  async function submit() {
    if (!issue) {
      setQtyError("Select an issued resource to return.");
      return;
    }
    const n = isIndividual ? assetIds.length : Number(quantity);
    if (!Number.isInteger(n) || n < 1 || n > returnLimit) {
      setQtyError(`Enter a whole number from 1 to ${returnLimit}.`);
      return;
    }
    if (isIndividual && assetIds.some((assetId) => !returnableAssetIds.includes(assetId))) {
      setQtyError("Choose only assets from this issue that have not already been returned.");
      return;
    }
    setQtyError(null);
    setError(null);
    setBusy(true);
    try {
      await onReturn({
        quantityReturned: n,
        issueId: issue.issueId,
        ...(isIndividual ? { assetIds } : {}),
        remarks,
      });
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit the return. Please try again.");
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => void openReturnForm()}
        className="rounded-md border border-gray-400 px-4 py-2 text-sm hover:bg-gray-50"
      >
        Return resource
      </button>
    );
  }

  return (
    <div className="space-y-4 rounded-md border border-gray-200 p-4">
      <p className="text-sm font-medium">Return resource</p>

      {loadingIssues && <p className="text-sm text-gray-500">Loading issued items…</p>}
      {issueError && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{issueError}</p>}

      {!loadingIssues && issues.length === 0 && !issueError && (
        <p className="text-sm text-gray-600">There are no outstanding issued items to return.</p>
      )}

      {issues.length > 1 && (
        <label className="block text-sm text-gray-600">
          Issued resource
          <select
            value={issueId ?? ""}
            onChange={(event) => {
              const nextIssueId = Number(event.target.value);
              const nextIssue = issues.find((item) => item.issueId === nextIssueId);
              setIssueId(nextIssueId);
              setAssetIds([]);
              setQuantity(String(nextIssue?.outstandingQuantity ?? 1));
            }}
            className={control}
          >
            {issues.map((item) => (
              <option key={item.issueId} value={item.issueId}>
                {item.requestNumber || `Issue #${item.issueId}`} · {item.outstandingQuantity} outstanding
              </option>
            ))}
          </select>
        </label>
      )}

      {issue && (isIndividual ? (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm text-gray-600">
            Select assets to return (up to {returnLimit})
          </legend>
          {returnableAssetIds.length ? returnableAssetIds.map((assetId) => (
            <label key={assetId} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={assetIds.includes(assetId)}
                onChange={(event) => setAssetIds((current) =>
                  event.target.checked
                    ? [...current, assetId]
                    : current.filter((value) => value !== assetId)
                )}
              />
              Asset #{assetId}
            </label>
          )) : <p className="text-sm text-gray-500">No unreturned assets remain on this issue.</p>}
        </fieldset>
      ) : (
        <div>
          <label htmlFor="return-qty" className="mb-1 block text-sm text-gray-600">
            Quantity returned (of {returnLimit})
          </label>
          <input
            id="return-qty"
            type="number"
            min={1}
            max={returnLimit}
            step={1}
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              setQtyError(null);
            }}
            aria-invalid={!!qtyError}
            className={control}
          />
        </div>
      ))}
      {qtyError && <p className="mt-1 text-xs text-red-600">{qtyError}</p>}

      <div>
        <label htmlFor="return-remarks" className="mb-1 block text-sm text-gray-600">
          Remarks (optional)
        </label>
        <textarea
          id="return-remarks"
          rows={2}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          className={control}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          onClick={submit}
          disabled={busy || loadingIssues || issues.length === 0}
          className="rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900 disabled:opacity-50"
        >
          {busy ? "Submitting..." : "Submit return"}
        </button>
        <button
          onClick={() => setOpen(false)}
          disabled={busy}
          className="px-4 py-2 text-sm text-gray-600 hover:text-black"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
