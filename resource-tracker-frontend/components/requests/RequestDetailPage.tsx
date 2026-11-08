"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import RequestForm from "@/app/requests/RequestForm";
import type { SessionUser } from "@/lib/useCurrentUser";
import type { Priority, RequestInput, ResourceRequest, ReturnInput } from "@/types/request";
import {
  approveRequest,
  cancelRequest,
  getRequest,
  queryRequest,
  rejectRequest,
  respondToQuery,
  returnResource,
  setPriority,
  startReview,
  updateRequest,
} from "@/lib/requestsApi";
import RequestDetails from "./RequestDetails";
import ReturnResource from "./ReturnResource";
import ReviewActions from "./ReviewActions";

interface Props {
  id: string;
  user: SessionUser;
}

// One request on its own page. What you can do here depends on your role.
export default function RequestDetailPage({ id, user }: Props) {
  const role = user.role;
  // The Department Manager only sees requests from their own department
  const department = role === "department_manager" ? user.department : undefined;

  const [request, setRequest] = useState<ResourceRequest | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getRequest(id)
      .then((r) => {
        if (cancelled) return;
        setRequest(r && (!department || r.department === department) ? r : null);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Failed to load this request. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [id, department, reloadKey]);

  const back = (
    <Link href="/requests" className="inline-flex text-sm text-gray-600 hover:text-black">
      ← Back to requests
    </Link>
  );

  if (loadError) {
    return (
      <div className="space-y-8">
        {back}
        <div className="flex items-center justify-between rounded-md bg-red-50 p-4 text-sm text-red-700">
          <span>{loadError}</span>
          <button
            onClick={() => {
              setLoadError(null);
              setRequest(undefined);
              setReloadKey((k) => k + 1);
            }}
            className="underline"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (request === undefined) {
    return <p className="text-sm text-gray-500">Loading request...</p>;
  }

  if (request === null) {
    return (
      <div className="space-y-8">
        {back}
        <p className="rounded-xl border border-white bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
          This request could not be found.
        </p>
      </div>
    );
  }

  const r = request;

  const handleEdit = async (input: RequestInput) => {
    setRequest(await updateRequest(r.id, input));
    setEditing(false);
  };
  const handleRespond = async (message: string) => setRequest(await respondToQuery(r.id, message));
  const handleReturn = async (input: ReturnInput) => setRequest(await returnResource(r.id, input));
  const handleCancel = async () => {
    if (!confirm("Cancel this request?")) return;
    setActionError(null);
    try {
      setRequest(await cancelRequest(r.id));
    } catch {
      setActionError("Failed to cancel the request. Please try again.");
    }
  };

  if (editing && role === "team_lead") {
    return (
      <div className="space-y-8">
        {back}
        <h1 className="text-2xl font-semibold">Edit Request {r.id}</h1>
        <RequestForm
          key={r.id}
          user={user}
          initial={{
            itemDescription: r.itemDescription,
            description: r.description,
            justification: r.justification,
            quantity: r.quantity,
            resourceId: r.resourceId,
            resourceSource: r.resourceSource,
            unitPrice: r.unitPrice,
            category: r.category,
            batchNumber: r.batchNumber,
            unitOfMeasure: r.unitOfMeasure,
            manufacturer: r.manufacturer,
            vendorId: r.vendorId,
            vendor: r.vendor,
            projectId: r.projectId,
            project: r.project,
            teamId: r.teamId,
            team: r.team,
            department: r.department,
            fulfilmentPreference: r.fulfilmentPreference,
            requiredDate: r.requiredDate,
            payload: r.payload,
          }}
          submitLabel="Resubmit for Review"
          onSubmit={handleEdit}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  const footer =
    role === "team_lead" ? (
      <ReturnResource key={r.id} request={r} onReturn={handleReturn} />
    ) : role === "department_manager" ? (
      <ReviewActions
        key={r.id}
        request={r}
        onStartReview={async () => setRequest(await startReview(r.id))}
        onSetPriority={async (p: Priority) => setRequest(await setPriority(r.id, p))}
        onApprove={async () => setRequest(await approveRequest(r.id))}
        onReject={async (reason) => setRequest(await rejectRequest(r.id, reason))}
        onQuery={async (message) => setRequest(await queryRequest(r.id, message))}
      />
    ) : undefined;

  const teamLeadActions =
    role === "team_lead"
      ? { onEdit: () => setEditing(true), onCancelRequest: handleCancel, onRespond: handleRespond }
      : {};

  return (
    <div className="space-y-8">
      {back}
      <h1 className="text-2xl font-semibold">Request {r.id}</h1>
      {actionError && <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">{actionError}</p>}
      <RequestDetails request={r} footer={footer} {...teamLeadActions} />
    </div>
  );
}
