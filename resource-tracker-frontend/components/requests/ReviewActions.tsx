"use client";

import { useState } from "react";
import { PRIORITIES, Priority, ResourceRequest, STATUS_LABELS } from "@/types/request";

interface Props {
  request: ResourceRequest;
  onStartReview: () => Promise<void>;
  onSetPriority: (priority: Priority) => Promise<void>;
  onApprove: () => Promise<void>;
  onReject: (reason: string) => Promise<void>;
  onQuery: (message: string) => Promise<void>;
}

type Panel = "reject" | "query" | null;

export default function ReviewActions({
  request: r,
  onStartReview,
  onSetPriority,
  onApprove,
  onReject,
  onQuery,
}: Props) {
  const [panel, setPanel] = useState<Panel>(null);
  const [text, setText] = useState("");
  const [textError, setTextError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setError(null);
    setBusy(true);
    try {
      await action();
      setPanel(null);
      setText("");
      setTextError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function openPanel(next: Exclude<Panel, null>) {
    setPanel(panel === next ? null : next);
    setText("");
    setTextError(null);
    setError(null);
  }

  function submitPanel() {
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      setTextError(
        panel === "reject" ? "Please give a reason for rejecting this request." : "Please type your question."
      );
      return;
    }
    setTextError(null);
    run(() => (panel === "reject" ? onReject(trimmed) : onQuery(trimmed)));
  }

  return (
    <div className="space-y-3 rounded-md border border-gray-200 p-4">
      <p className="text-sm font-medium">Review</p>

      {r.status === "pending" && (
        <>
          <p className="text-sm text-gray-600">
            Start the review to assign a priority and make a decision.
          </p>
          <button
            onClick={() => run(onStartReview)}
            disabled={busy}
            className="rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900 disabled:opacity-50"
          >
            {busy ? "Starting..." : "Start review"}
          </button>
        </>
      )}

      {r.status === "under_review" && (
        <>
          <div>
            <label htmlFor="priority" className="mb-1 block text-sm text-gray-600">
              Priority
            </label>
            <select
              id="priority"
              value={r.priority ?? ""}
              disabled={busy}
              onChange={(e) => run(() => onSetPriority(e.target.value as Priority))}
              className="rounded-md border border-gray-800 bg-white px-3 py-2 text-sm capitalize"
            >
              <option value="" disabled>
                Select priority
              </option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
            {!r.priority && (
              <p className="mt-1 text-xs text-gray-500">Assign a priority to enable approval.</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => run(onApprove)}
              disabled={busy || !r.priority}
              className="rounded-md bg-green-700 px-4 py-2 text-sm text-white hover:bg-green-800 disabled:opacity-50"
            >
              Approve
            </button>
            <button
              onClick={() => openPanel("reject")}
              disabled={busy}
              className="rounded-md border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Reject
            </button>
            <button
              onClick={() => openPanel("query")}
              disabled={busy}
              className="rounded-md border border-gray-400 px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              Query
            </button>
          </div>

          {panel && (
            <div className="space-y-2">
              <label htmlFor="review-text" className="block text-sm font-medium">
                {panel === "reject" ? "Reason for rejection (required)" : "Your question for the Team Lead"}
              </label>
              <textarea
                id="review-text"
                rows={3}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setTextError(null);
                }}
                aria-invalid={!!textError}
                className="w-full rounded-md border border-gray-400 px-3 py-2 text-sm"
              />
              {textError && <p className="text-xs text-red-600">{textError}</p>}
              <div className="flex gap-2">
                <button
                  onClick={submitPanel}
                  disabled={busy}
                  className={`rounded-md px-4 py-2 text-sm text-white disabled:opacity-50 ${
                    panel === "reject" ? "bg-red-700 hover:bg-red-800" : "bg-teal-950 hover:bg-teal-900"
                  }`}
                >
                  {busy ? "Saving..." : panel === "reject" ? "Confirm rejection" : "Send query"}
                </button>
                <button
                  onClick={() => openPanel(panel)}
                  disabled={busy}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-black"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {r.status !== "pending" && r.status !== "under_review" && (
        <p className="text-sm text-gray-600">
          No review actions are available for {STATUS_LABELS[r.status].toLowerCase()} requests.
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
