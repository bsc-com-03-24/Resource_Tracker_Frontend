"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import RequestForm from "@/app/requests/RequestForm";
import type { SessionUser } from "@/lib/useCurrentUser";
import type { Priority, RequestInput, ResourceRequest, ReturnInput } from "@/types/request";
import { getTeams as getTeamReferences } from "@/lib/requestReference";
import {
  getDepartments,
  getTeams as getManagedTeams,
} from "@/lib/usersApi";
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

type ExternalRequestNames = {
  team: string;
  project: string;
  department: string;
};

// One request on its own page. What you can do here depends on your role.
export default function RequestDetailPage({ id, user }: Props) {
  const role = user.role;
  // The Department Manager only sees requests from their own department
  const department = role === "department_manager" ? user.department : undefined;

  const [request, setRequest] = useState<ResourceRequest | null | undefined>(undefined);
  const [externalNames, setExternalNames] = useState<ExternalRequestNames | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    getRequest(id)
      .then(async (r) => {
        if (cancelled) return;
        setExternalNames(null);
        if (!r) {
          setRequest(null);
          return;
        }
        const existingDepartment = r.department.trim();
        const fallbackNames: ExternalRequestNames = {
          team: r.team && !/^\d+$/.test(r.team) ? r.team : "Team name unavailable",
          project: r.project && !/^\d+$/.test(r.project) ? r.project : "Project name unavailable",
          department: existingDepartment && !/^\d+$/.test(existingDepartment)
            ? existingDepartment
            : "Not available",
        };
        setRequest(!department || fallbackNames.department === department ? r : null);

        const [teamResult, managedTeamResult, departmentResult] =
          await Promise.allSettled([
            getTeamReferences(),
            getManagedTeams(),
            getDepartments(),
          ]);
        if (cancelled) return;

        const teamReferences = teamResult.status === "fulfilled" ? teamResult.value : [];
        const managedTeams = managedTeamResult.status === "fulfilled" ? managedTeamResult.value : [];
        const departmentOptions = departmentResult.status === "fulfilled" ? departmentResult.value : [];
        [teamResult, managedTeamResult, departmentResult].forEach(
          (result) => {
            if (result.status === "rejected") {
              console.error(`Could not resolve a name for external request ${r.id}.`, result.reason);
            }
          }
        );

        const team = teamReferences.find((item) => item.id === r.teamId);
        const managedTeam = managedTeams.find((item) => String(item.id) === r.teamId);
        const project = team?.projects.find((item) => item.id === r.projectId)
          ?? teamReferences.flatMap((item) => item.projects).find((item) => item.id === r.projectId);
        const departmentName = departmentOptions.find(
          (item) => item.id === managedTeam?.departmentId
        )?.name;
        const names: ExternalRequestNames = {
          ...fallbackNames,
          team:
            (fallbackNames.team !== "Team name unavailable" && fallbackNames.team) ||
            managedTeam?.name ||
            team?.name ||
            fallbackNames.team,
          project:
            (fallbackNames.project !== "Project name unavailable" && fallbackNames.project) ||
            project?.name ||
            fallbackNames.project,
          department: departmentName ?? fallbackNames.department,
        };
        if (r.resourceSource === "external" && department && names.department === "Not available") {
          setRequest(null);
          setLoadError("Could not verify this request's department. Please try again.");
          return;
        }
        const visible = !department || names.department === department;
        setExternalNames(visible ? names : null);
        setRequest(visible ? r : null);
      })
      .catch((error: unknown) => {
        console.error(`Could not load request ${id}.`, error);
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
      <h1 className="text-2xl font-semibold">
        {r.resourceSource === "external" ? "Request details" : `Request ${r.id}`}
      </h1>
      {actionError && <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">{actionError}</p>}
      <RequestDetails
        request={r}
        externalNames={externalNames ?? undefined}
        footer={footer}
        {...teamLeadActions}
      />
    </div>
  );
}
