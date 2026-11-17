"use client";

import { ReactNode, useState } from "react";
import {
  CANCELLABLE_STATUSES,
  EDITABLE_STATUSES,
  RequestStatus,
  ResourceRequest,
} from "@/types/request";
import StatusBadge from "./StatusBadge";

interface Props {
  request: ResourceRequest;
  externalNames?: {
    team: string;
    project: string;
    department: string;
  };
  /** Team Lead actions. Leave out to hide the button. */
  onEdit?: () => void;
  onCancelRequest?: () => void;
  onRespond?: (message: string) => Promise<void>;
  /** Extra actions shown at the bottom (e.g. Department Manager review buttons). */
  footer?: ReactNode;
}

const STATUS_HELP: Record<RequestStatus, string> = {
  pending: "Waiting for a Department Manager to start the review.",
  approved: "This request was approved and the resource was assigned to the requesting team.",
  rejected: "This request was rejected. You can edit it and resubmit.",
  queried: "The reviewer has a question. Reply below, then edit and resubmit.",
  waitlisted: "This request is waiting for resources to become available.",
  cancelled: "This request was cancelled.",
  partially_approved: "Some requested quantities were approved.",
  completed: "This request has been completed.",
};

const BANNER: Record<RequestStatus, string> = {
  pending: "bg-yellow-50 text-yellow-800",
  approved: "bg-green-50 text-green-800",
  rejected: "bg-red-50 text-red-800",
  queried: "bg-blue-50 text-blue-800",
  waitlisted: "bg-yellow-50 text-yellow-800",
  cancelled: "bg-gray-100 text-gray-700",
  partially_approved: "bg-amber-50 text-amber-800",
  completed: "bg-teal-50 text-teal-800",
};

export default function RequestDetails({
  request: r,
  externalNames,
  onEdit,
  onCancelRequest,
  onRespond,
  footer,
}: Props) {
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const canEdit = !!onEdit && EDITABLE_STATUSES.includes(r.status);
  const canCancel = !!onCancelRequest && CANCELLABLE_STATUSES.includes(r.status);
  const canReply = !!onRespond && r.status === "queried";
  const isExternal = r.resourceSource === "external";
  const requestedLineItems = r.requestedLineItems?.length
    ? r.requestedLineItems
    : [{ lineItemId: null, resourceId: r.resourceId, name: r.itemDescription, quantity: r.quantity }];

  // Who made the final decision, and when
  const decision = [...r.history]
    .reverse()
    .find((h) => h.action === "Approved" || h.action === "Rejected");

  async function sendReply() {
    if (!onRespond) return;
    if (reply.trim().length < 2) {
      setReplyError("Please type a reply.");
      return;
    }
    setSending(true);
    setReplyError(null);
    try {
      await onRespond(reply.trim());
      setReply("");
    } catch {
      setReplyError("Failed to send your reply. Please try again.");
    } finally {
      setSending(false);
    }
  }

  const requestDate = r.date && !Number.isNaN(new Date(r.date).getTime())
    ? new Date(r.date).toLocaleDateString()
    : "Not available";

  return (
    <div className="space-y-6 rounded-xl border bg-white p-4 shadow-sm border-white sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <StatusBadge status={r.status} />
      </div>

      {/* Status banner: what the status means and who decided */}
      <div className={`rounded-md p-3 text-sm ${BANNER[r.status]}`}>
        <p>{STATUS_HELP[r.status]}</p>
        {decision && (r.status === "approved" || r.status === "rejected") && (
          <p className="mt-1 text-xs">
            {decision.action} by {decision.by} on {new Date(decision.at).toLocaleString()}
          </p>
        )}
      </div>

      {r.status === "rejected" && r.rejectionReason && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          <p className="font-medium">Reason for rejection</p>
          <p>{r.rejectionReason}</p>
        </div>
      )}

      <div>
        <p className="text-sm text-gray-500">Description</p>
        <p className="mt-1 whitespace-pre-wrap text-sm">{r.description || "—"}</p>
      </div>

      <section aria-labelledby="requested-resources-heading">
        <h3 id="requested-resources-heading" className="text-sm font-semibold text-gray-700">Requested resources</h3>
        <ul className="mt-2 divide-y divide-gray-100 rounded-md border border-gray-100 px-3">
          {requestedLineItems.map((item, index) => (
            <li key={item.lineItemId ?? `${item.resourceId}-${index}`} className="flex items-center justify-between gap-4 py-2 text-sm">
              <span>{item.name || (item.resourceId ? `Resource ${item.resourceId}` : "Resource")}</span>
              <span className="shrink-0 font-medium">Quantity: {item.quantity}</span>
            </li>
          ))}
        </ul>
      </section>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-gray-500">Project</dt>
          <dd>{externalNames?.project || r.project || "Not available"}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Requesting team</dt>
          <dd>{externalNames?.team || r.team || "Not available"}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Justification</dt>
          <dd>{r.justification || "Not available"}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Priority</dt>
          <dd className="capitalize">{r.priority ?? "Not set yet"}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Request date</dt>
          <dd>{requestDate}</dd>
        </div>
      </dl>

      {r.assignment && (
        <div className="rounded-md bg-green-50 p-4 text-sm text-green-900">
          <p className="font-medium">Resource assigned</p>
          <p>
            {r.assignment.quantity} x {r.itemDescription} assigned to {r.assignment.team} (
            {r.assignment.department})
          </p>
          <p className="text-xs">
            By {r.assignment.assignedBy} on {new Date(r.assignment.assignedAt).toLocaleString()}
          </p>
        </div>
      )}

      {r.resourceReturn && (
        <div className="rounded-md bg-gray-50 p-3 text-sm">
          <p className="font-medium">Resource return</p>
          <p>
            {r.resourceReturn.quantityReturned} of {r.quantity} returned · condition:{" "}
            {r.resourceReturn.condition}
          </p>
          {r.resourceReturn.remarks && <p className="text-gray-600">{r.resourceReturn.remarks}</p>}
          <p className="text-xs text-gray-500">
            {r.resourceReturn.confirmedAt
              ? `Confirmed by ${r.resourceReturn.confirmedBy} on ${new Date(
                  r.resourceReturn.confirmedAt
                ).toLocaleString()}`
              : "Waiting for the Department Manager to confirm."}
          </p>
        </div>
      )}

      {(!isExternal || canReply) && (
        <div>
          {!isExternal && (
            <>
              <p className="mb-2 text-sm font-medium">Comments ({r.comments.length})</p>
              {r.comments.length === 0 ? (
                <p className="text-sm text-gray-500">No comments yet.</p>
              ) : (
                <ul className="space-y-2">
                  {r.comments.map((c) => (
                    <li
                      key={c.id}
                      className={`rounded-md p-3 text-sm ${c.type === "query" ? "bg-blue-50" : "bg-gray-50"}`}
                    >
                      <p className="font-medium">
                        {c.author}{" "}
                        <span className="text-xs font-normal text-gray-500">
                          ({c.type}) {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </p>
                      <p>{c.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {canReply && (
            <div className="mt-3 space-y-2">
              {isExternal && <p className="text-sm font-medium">Respond to manager's query</p>}
              <textarea
                rows={3}
                placeholder="Reply to the manager's query..."
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm border-white shadow-sm"
              />
              {replyError && <p className="text-xs text-red-600">{replyError}</p>}
              <button
                onClick={sendReply}
                disabled={sending}
                className="rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900 disabled:opacity-50"
              >
                {sending ? "Sending..." : "Send reply"}
              </button>
            </div>
          )}
        </div>
      )}

      <div>
        <p className="mb-2 text-sm font-medium">History</p>
        <ol className="space-y-2 border-l-2 border-gray-200 pl-4">
          {r.history.map((h) => (
            <li key={h.id} className="text-sm">
              <p className="font-medium">{h.action}</p>
              <p className="text-xs text-gray-500">
                {h.by} · {new Date(h.at).toLocaleString()}
              </p>
              {h.note && <p className="text-gray-600">{h.note}</p>}
            </li>
          ))}
        </ol>
      </div>

      {(canEdit || canCancel) && (
        <div className="flex gap-2">
          {canEdit && (
            <button
              onClick={onEdit}
              className="rounded-md border px-4 py-2 text-sm border-white shadow-sm"
            >
              Edit Request
            </button>
          )}
          {!onEdit && EDITABLE_STATUSES.includes(r.status) && (
            <button type="button" disabled title="The backend response does not include the original line item details required to edit this request." className="rounded-md border px-4 py-2 text-sm opacity-60">
              Edit Request unavailable
            </button>
          )}
          {canCancel && (
            <button
              onClick={onCancelRequest}
              className="rounded-md border border-red-300 px-4 py-2 text-sm text-red-700"
            >
              Cancel request
            </button>
          )}
        </div>
      )}

      {footer}
    </div>
  );
}
