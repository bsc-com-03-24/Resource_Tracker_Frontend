
"use client";

import { useState } from "react";
import {
  PRIORITIES,
  Priority,
  ResourceRequest,
  STATUS_LABELS,
} from "@/types/request";

interface ApprovedLineItem {
  lineItemId: number;
  quantity: number;
  expectedFulfillmentDate?: string;
  approvedDurationDays?: number;
}

interface ApprovalDecision {
  commentApproval: string;
  approvedQuantities: ApprovedLineItem[];
}

interface Props {
  request: ResourceRequest;
  onSetPriority: (priority: Priority) => Promise<void>;
  onApprove: (decision: ApprovalDecision) => Promise<void>;
  onReject: (reason: string) => Promise<void>;
  onQuery: (message: string) => Promise<void>;
  onWaitlist: (message: string) => Promise<void>;
}

type Panel = "reject" | "query" | "waitlist" | null;

interface ApprovalRow {
  lineItemId: number | null;
  name: string;
  requestedQuantity: number;
  approvedQuantity: string;
  expectedFulfillmentDate: string;
  approvedDurationDays: string;
  requestedDurationDays?: number;
}

export default function ReviewActions({
  request: r,
  onSetPriority,
  onApprove,
  onReject,
  onQuery,
  onWaitlist,
}: Props) {
  const initialRows: ApprovalRow[] = r.requestedLineItems?.length
    ? r.requestedLineItems.map((item) => ({
        lineItemId: item.lineItemId,
        name: item.name,
        requestedQuantity: item.quantity,
        approvedQuantity: String(item.quantity),
        expectedFulfillmentDate: "",
        approvedDurationDays: item.requestedDurationDays
          ? String(item.requestedDurationDays)
          : "",
        requestedDurationDays: item.requestedDurationDays,
      }))
    : [
        {
          lineItemId: r.approvalQuantities?.[0]?.lineItemId ?? null,
          name: r.itemDescription,
          requestedQuantity: r.quantity,
          approvedQuantity: String(r.quantity),
          expectedFulfillmentDate: "",
          approvedDurationDays: "",
        },
      ];

  const [rows, setRows] = useState<ApprovalRow[]>(initialRows);
  const [approvalComment, setApprovalComment] = useState("");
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
      setError(
        e instanceof Error
          ? e.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  function updateRow(
    index: number,
    field: keyof ApprovalRow,
    value: string
  ) {
    setRows((current) =>
      current.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      )
    );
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
        panel === "reject"
          ? "Please give a reason for rejecting this request."
          : panel === "waitlist"
            ? "Please give a reason for waitlisting this request."
            : "Please type your question."
      );
      return;
    }

    setTextError(null);

    run(() => {
      if (panel === "reject") return onReject(trimmed);
      if (panel === "waitlist") return onWaitlist(trimmed);
      return onQuery(trimmed);
    });
  }

  function submitApproval() {
    setError(null);

    const approvedQuantities: ApprovedLineItem[] = [];

    for (const row of rows) {
      const quantity = Number(row.approvedQuantity);

      if (
        !Number.isInteger(quantity) ||
        quantity < 0 ||
        quantity > row.requestedQuantity
      ) {
        setError(
          `Enter a valid approved quantity between 0 and ${row.requestedQuantity} for ${row.name}.`
        );
        return;
      }

      if (quantity === 0) continue;

      if (row.lineItemId === null) {
        setError(
          `The line item ID for ${row.name} is missing. The request cannot be approved until the backend provides it.`
        );
        return;
      }

      const approvedDuration = row.approvedDurationDays.trim()
        ? Number(row.approvedDurationDays)
        : undefined;

      if (
        approvedDuration !== undefined &&
        (!Number.isInteger(approvedDuration) || approvedDuration <= 0)
      ) {
        setError(`Enter a valid approved duration for ${row.name}.`);
        return;
      }

      approvedQuantities.push({
        lineItemId: row.lineItemId,
        quantity,
        ...(row.expectedFulfillmentDate
          ? {
              expectedFulfillmentDate:
                row.expectedFulfillmentDate,
            }
          : {}),
        ...(approvedDuration !== undefined
          ? { approvedDurationDays: approvedDuration }
          : {}),
      });
    }

    if (approvedQuantities.length === 0) {
      setError("Approve at least one resource line before continuing.");
      return;
    }

    run(() =>
      onApprove({
        commentApproval: approvalComment.trim(),
        approvedQuantities,
      })
    );
  }

  const isReviewable = r.status === "pending";

  return (
    <div className="space-y-5 rounded-md border border-gray-200 p-4">
      <p className="text-sm font-semibold">Department Manager Review</p>

      {isReviewable && (
        <>
          <div>
            <label
              htmlFor="priority"
              className="mb-1 block text-sm text-gray-600"
            >
              Request priority
            </label>

            <select
              id="priority"
              value={r.priority ?? ""}
              disabled={busy}
              onChange={(e) =>
                run(() =>
                  onSetPriority(e.target.value as Priority)
                )
              }
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm capitalize"
            >
              <option value="" disabled>
                Select priority
              </option>

              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority.charAt(0).toUpperCase() +
                    priority.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold">
                Review requested resources
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Enter the quantity approved for each resource.
                Enter zero to leave a resource unapproved.
              </p>
            </div>

            {rows.map((row, index) => (
              <div
                key={`${row.lineItemId ?? row.name}-${index}`}
                className="space-y-3 rounded-lg border border-gray-200 p-3"
              >
                <div>
                  <p className="text-sm font-medium">
                    {row.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    Requested quantity: {row.requestedQuantity}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor={`approved-quantity-${index}`}
                    className="mb-1 block text-sm text-gray-600"
                  >
                    Approved quantity
                  </label>

                  <input
                    id={`approved-quantity-${index}`}
                    type="number"
                    min={0}
                    max={row.requestedQuantity}
                    step={1}
                    value={row.approvedQuantity}
                    disabled={busy}
                    onChange={(e) =>
                      updateRow(
                        index,
                        "approvedQuantity",
                        e.target.value
                      )
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>

                {Number(row.approvedQuantity) > 0 && (
                  <>
                    <div>
                      <label
                        htmlFor={`fulfillment-date-${index}`}
                        className="mb-1 block text-sm text-gray-600"
                      >
                        Expected fulfilment date
                      </label>

                      <input
                        id={`fulfillment-date-${index}`}
                        type="date"
                        value={row.expectedFulfillmentDate}
                        disabled={busy}
                        onChange={(e) =>
                          updateRow(
                            index,
                            "expectedFulfillmentDate",
                            e.target.value
                          )
                        }
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      />
                    </div>

                    {row.requestedDurationDays !== undefined && (
                      <div>
                        <label
                          htmlFor={`approved-duration-${index}`}
                          className="mb-1 block text-sm text-gray-600"
                        >
                          Approved duration (days)
                        </label>

                        <input
                          id={`approved-duration-${index}`}
                          type="number"
                          min={1}
                          step={1}
                          value={row.approvedDurationDays}
                          disabled={busy}
                          onChange={(e) =>
                            updateRow(
                              index,
                              "approvedDurationDays",
                              e.target.value
                            )
                          }
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          <div>
            <label
              htmlFor="approval-comment"
              className="mb-1 block text-sm text-gray-600"
            >
              Approval comment (optional)
            </label>

            <textarea
              id="approval-comment"
              rows={3}
              value={approvalComment}
              disabled={busy}
              onChange={(e) => setApprovalComment(e.target.value)}
              placeholder="Add a comment about this decision..."
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-nowrap items-center gap-2 overflow-x-auto border-t border-gray-200 pt-4">
            <button
              type="button"
              onClick={submitApproval}
              disabled={busy}
              className="shrink-0 whitespace-nowrap rounded-md bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {busy ? "Saving..." : "Submit approval"}
            </button>

            <button
              type="button"
              onClick={() => openPanel("reject")}
              disabled={busy}
              className="shrink-0 whitespace-nowrap rounded-md bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
            >
              Reject entire request
            </button>

            <button
              type="button"
              onClick={() => openPanel("query")}
              disabled={busy}
              className="shrink-0 whitespace-nowrap rounded-md bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
            >
              Request clarification
            </button>

            <button
              type="button"
              onClick={() => openPanel("waitlist")}
              disabled={busy}
              className="shrink-0 whitespace-nowrap rounded-md bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
            >
              Waitlist request
            </button>
          </div>

          {panel && (
            <div className="space-y-2">
              <label
                htmlFor="review-text"
                className="block text-sm font-medium"
              >
                {panel === "reject"
                  ? "Reason for rejecting the entire request"
                  : panel === "waitlist"
                    ? "Reason for waitlisting the request"
                    : "Question for the Team Lead"}
              </label>

              <textarea
                id="review-text"
                rows={3}
                value={text}
                disabled={busy}
                onChange={(e) => {
                  setText(e.target.value);
                  setTextError(null);
                }}
                aria-invalid={!!textError}
                className="w-full rounded-md border border-gray-400 px-3 py-2 text-sm"
              />

              {textError && (
                <p className="text-xs text-red-600">{textError}</p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={submitPanel}
                  disabled={busy}
                  className={`rounded-md px-4 py-2 text-sm text-white disabled:opacity-50 ${
                    panel === "reject"
                      ? "bg-red-700 hover:bg-red-800"
                      : panel === "waitlist"
                        ? "bg-amber-700 hover:bg-amber-800"
                        : "bg-teal-950 hover:bg-teal-900"
                  }`}
                >
                  {busy
                    ? "Saving..."
                    : panel === "reject"
                      ? "Confirm rejection"
                      : panel === "waitlist"
                        ? "Confirm waitlist"
                        : "Send clarification"}
                </button>

                <button
                  type="button"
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

      {!isReviewable && (
        <p className="text-sm text-gray-600">
          No review actions are available for{" "}
          {STATUS_LABELS[r.status].toLowerCase()} requests.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}
