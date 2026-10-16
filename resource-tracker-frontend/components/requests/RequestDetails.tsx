"use client";

import { useState } from "react";
import { ResourceRequest } from "@/types/request";
import StatusBadge from "./StatusBadge";

interface Props {
  request: ResourceRequest;
  onEdit: () => void;
  onCancelRequest: () => void;
  onRespond: (message: string) => Promise<void>;
}

export default function RequestDetails({ request: r, onEdit, onCancelRequest, onRespond }: Props) {
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const canEdit = r.status === "queried";
  const canCancel = r.status === "pending" || r.status === "queried";

  async function sendReply() {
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

  const items: [string, string][] = [
    ["Request ID", r.id],
    ["Manufacturer's label", r.manufacturerLabel],
    ["Batch number", r.batchNumber],
    ["Vendor", r.vendor],
    ["Department", r.department],
    ["Project", r.project],
    ["Requesting team", r.team],
    ["Requester", r.requester],
    ["Assigned approver", r.assignedApprover],
    ["Priority", r.priority],
    ["Quantity", String(r.quantity)],
    ["Unit price", r.price.toLocaleString()],
    ["Total cost", (r.price * r.quantity).toLocaleString()],
    ["Submitted", new Date(r.createdAt).toLocaleString()],
  ];

  return (
    <div className="space-y-5 rounded-lg border bg-white p-5 shadow-sm border-white">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold">{r.itemDescription}</h2>
        <StatusBadge status={r.status} />
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        {items.map(([label, value]) => (
          <div key={label}>
            <dt className="text-gray-500">{label}</dt>
            <dd className={label === "Priority" ? "capitalize" : ""}>{value}</dd>
          </div>
        ))}
      </dl>

      {r.status === "rejected" && r.rejectionReason && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          <p className="font-medium">Rejection reason</p>
          <p>{r.rejectionReason}</p>
        </div>
      )}

      <div>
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

        {r.status === "queried" && (
          <div className="mt-3 space-y-2">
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
              className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send reply"}
            </button>
          </div>
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">History</p>
        <ol className="space-y-2 border-l-2 border-white pl-4">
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
            <button onClick={onEdit} className="rounded-md border px-4 py-2 text-sm border-white shadow-sm">
              Edit and resubmit
            </button>
          )}
          {canCancel && (
            <button onClick={onCancelRequest} className="rounded-md border border-red-300 px-4 py-2 text-sm text-red-700">
              Cancel request
            </button>
          )}
        </div>
      )}
    </div>
  );
}
