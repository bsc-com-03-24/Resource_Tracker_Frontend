"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  getRequestIssues,
  getRequests,
  updateIssueWorkflow,
  type StockIssue,
  type StockReturnReview,
} from "@/lib/requestsApi";
import { fetchResourceRecord } from "@/lib/inventory/api";
import type { Resource } from "@/lib/inventory/types";
import { formatDayTime } from "@/lib/inventory/format";
import type { SessionUser } from "@/lib/useCurrentUser";

type IssueContext = {
  requestId: string;
  requester: string;
  issue: StockIssue;
  resource: Resource | null;
};

type ReturnEntry = IssueContext & { returned: StockReturnReview };
type ReturnCondition = NonNullable<StockReturnReview["condition"]>;

const CONDITIONS: readonly ReturnCondition[] = [
  "USABLE",
  "DAMAGED",
  "LOST",
  "QUARANTINED",
];

async function loadIssueContexts(
  requests: Awaited<ReturnType<typeof getRequests>>,
  allowedTeamIds?: ReadonlySet<number>,
): Promise<IssueContext[]> {
  const groupedIssues = await Promise.all(
    requests.map(async (request) => ({
      request,
      issues: await getRequestIssues(request.id),
    })),
  );
  const internalIssues = groupedIssues.flatMap(({ request, issues }) =>
    issues
      .filter(
        (issue) =>
          issue.requestId === Number(request.id) &&
          (!allowedTeamIds || allowedTeamIds.has(issue.teamId)) &&
          issue.fulfillmentPreference === "INTERNAL" &&
          issue.returnTrackingEnabled,
      )
      .map((issue) => ({
        requestId: request.id,
        requester: request.requester,
        issue,
      })),
  );
  const resourceIds = [
    ...new Set(
      internalIssues.flatMap(({ issue }) =>
        issue.resourceId === null ? [] : [issue.resourceId],
      ),
    ),
  ];
  const resources = new Map<number, Resource>(
    await Promise.all(
      resourceIds.map(async (id) => [
        id,
        await fetchResourceRecord(String(id)),
      ] as const),
    ),
  );

  return internalIssues.map(({ requestId, requester, issue }) => ({
    requestId,
    requester,
    issue,
    resource:
      issue.resourceId === null ? null : resources.get(issue.resourceId) ?? null,
  }));
}

function isQuantityTracked(context: IssueContext): boolean {
  return (
    context.resource?.type === "INTERNAL" &&
    context.resource.trackingMethod === "QUANTITY"
  );
}

export default function InventoryReturnWorkflow({
  user,
  onUpdated,
  inlineOpen = false,
  onClose,
}: {
  user: SessionUser;
  onUpdated: (message: string) => void;
  inlineOpen?: boolean;
  onClose?: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isTeamLead = user.role === "team_lead";
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"team-lead" | "manager-list" | "manager-confirm">(
    "team-lead",
  );
  const [contexts, setContexts] = useState<IssueContext[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedIssueId, setSelectedIssueId] = useState("");
  const [selectedReturnId, setSelectedReturnId] = useState<number | null>(null);
  const [returnQuantity, setReturnQuantity] = useState("");
  const [returnNote, setReturnNote] = useState("");
  const [condition, setCondition] = useState<ReturnCondition>("USABLE");
  const [confirmedQuantity, setConfirmedQuantity] = useState("");
  const [inspectionNote, setInspectionNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      let requests;
      let allowedTeamIds: Set<number> | undefined;
      if (isTeamLead) {
        allowedTeamIds = new Set(user.teamIds ?? []);
        if (allowedTeamIds.size === 0) {
          throw new Error(
            "Your profile does not include team membership, so issued resources cannot be loaded.",
          );
        }
        requests = await getRequests();
      } else {
        if (
          !Number.isSafeInteger(user.id) ||
          user.id <= 0 ||
          typeof user.departmentId !== "number" ||
          !Number.isSafeInteger(user.departmentId) ||
          user.departmentId <= 0
        ) {
          throw new Error(
            "Your authenticated profile is missing a valid manager or department ID.",
          );
        }
        requests = await getRequests({ assignedManagerId: String(user.id) });
      }
      setContexts(await loadIssueContexts(requests, allowedTeamIds));
    } catch (error) {
      setContexts([]);
      setLoadError(
        error instanceof Error ? error.message : "Unable to load resource returns.",
      );
    } finally {
      setLoading(false);
    }
  }, [isTeamLead, user]);

  useEffect(() => {
    if (!isTeamLead) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [isTeamLead, open]);

  useEffect(() => {
    if (!isTeamLead && inlineOpen) {
      void Promise.resolve().then(load);
    }
  }, [inlineOpen, isTeamLead, load]);

  const eligibleIssues = useMemo(
    () =>
      contexts.filter(
        (context) =>
          isQuantityTracked(context) && context.issue.outstandingQuantity > 0,
      ),
    [contexts],
  );
  const selectedIssue = eligibleIssues.find(
    (context) => String(context.issue.issueId) === selectedIssueId,
  );
  const returnEntries = useMemo<ReturnEntry[]>(
    () =>
      contexts.flatMap((context) =>
        context.issue.returns.map((returned) => ({ ...context, returned })),
      ),
    [contexts],
  );
  const selectedReturn = returnEntries.find(
    (entry) => entry.returned.returnId === selectedReturnId,
  );

  function showDialog() {
    setActionError("");
    setLoadError("");
    setView(isTeamLead ? "team-lead" : "manager-list");
    setSelectedIssueId("");
    setSelectedReturnId(null);
    setReturnQuantity("");
    setReturnNote("");
    setConfirmedQuantity("");
    setInspectionNote("");
    setOpen(true);
    void load();
  }

  function closeDialog() {
    setOpen(false);
    setSelectedReturnId(null);
    onClose?.();
  }

  async function submitReturn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedIssue || busy) return;
    setActionError("");
    const quantity = Number(returnQuantity);
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setActionError("Enter a positive whole-number quantity.");
      return;
    }
    if (quantity > selectedIssue.issue.outstandingQuantity) {
      setActionError(
        `Quantity cannot exceed the outstanding ${selectedIssue.issue.outstandingQuantity}.`,
      );
      return;
    }

    setBusy(true);
    try {
      const previousReturnIds = new Set(
        selectedIssue.issue.returns.map((returned) => returned.returnId),
      );
      await updateIssueWorkflow(selectedIssue.requestId, {
        action: "SUBMIT_RETURN",
        issueId: selectedIssue.issue.issueId,
        quantity,
        ...(returnNote.trim() ? { note: returnNote.trim() } : {}),
      });

      let message =
        "Return submitted. Its status could not be refreshed; reopen returns to check.";
      try {
        const refreshedIssues = await getRequestIssues(selectedIssue.requestId);
        const refreshedIssue = refreshedIssues.find(
          (issue) => issue.issueId === selectedIssue.issue.issueId,
        );
        const newReturns =
          refreshedIssue?.returns.filter(
            (returned) => !previousReturnIds.has(returned.returnId),
          ) ?? [];
        if (newReturns.length === 1) {
          message = `Return submitted. Status: ${newReturns[0].status}.`;
        }
      } catch {
        message =
          "Return submitted, but its status could not be refreshed. Reopen returns to check.";
      }
      setOpen(false);
      onUpdated(message);
      void load();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to submit the return.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyReturn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedReturn || busy || selectedReturn.returned.status !== "PENDING") {
      return;
    }
    if (!isQuantityTracked(selectedReturn)) {
      setActionError(
        "Only quantity-tracked resources can be verified in this workflow.",
      );
      return;
    }
    setActionError("");
    const quantity =
      confirmedQuantity.trim() === ""
        ? selectedReturn.returned.quantity
        : Number(confirmedQuantity);
    if (
      (!Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > selectedReturn.returned.quantity)
    ) {
      setActionError(
        `Confirmed quantity must be a positive whole number no greater than ${selectedReturn.returned.quantity}.`,
      );
      return;
    }

    setBusy(true);
    let updatedMessage =
      "Return verification was submitted, but its status could not be refreshed.";
    try {
      await updateIssueWorkflow(selectedReturn.requestId, {
        action: "VERIFY_RETURN",
        issueId: selectedReturn.issue.issueId,
        returnId: selectedReturn.returned.returnId,
        condition,
        quantity,
        ...(inspectionNote.trim() ? { note: inspectionNote.trim() } : {}),
      });

      try {
        const refreshedIssues = await getRequestIssues(selectedReturn.requestId);
        const refreshedReturn = refreshedIssues
          .find((issue) => issue.issueId === selectedReturn.issue.issueId)
          ?.returns.find(
            (returned) => returned.returnId === selectedReturn.returned.returnId,
          );
        if (refreshedReturn) {
          updatedMessage = `Return status: ${refreshedReturn.status}.`;
          setContexts((current) =>
            current.map((context) =>
              context.issue.issueId === selectedReturn.issue.issueId
                ? {
                    ...context,
                    issue: {
                      ...context.issue,
                      returns: context.issue.returns.map((returned) =>
                        returned.returnId === refreshedReturn.returnId
                          ? refreshedReturn
                          : returned,
                      ),
                    },
                  }
                : context,
            ),
          );
        } else {
          updatedMessage =
            "Return verification was submitted, but the updated return record could not be found.";
        }
      } catch {
        updatedMessage =
          "Return verification was submitted, but its status could not be refreshed.";
      }
      setView("manager-list");
      setSelectedReturnId(null);
      setConfirmedQuantity("");
      setInspectionNote("");
      setSuccessMessage(updatedMessage);
      onUpdated(updatedMessage);
      void load();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to verify the return.",
      );
    } finally {
      setBusy(false);
    }
  }

  const title =
    view === "manager-confirm"
      ? "Confirm Resource Return"
      : isTeamLead
        ? "Return Resource"
        : "Resource Returns";

  return (
    <>
      {isTeamLead && (
        <button
          type="button"
          onClick={showDialog}
          className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2a4d45]"
        >
          Return Resource
        </button>
      )}
      {isTeamLead && (
        <dialog
          ref={dialogRef}
          onClose={() => setOpen(false)}
          aria-labelledby="inventory-return-title"
          className="m-auto max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] p-6 text-[#1f3d36] backdrop:bg-black/40"
        >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="inventory-return-title" className="text-lg font-semibold">
              {title}
            </h2>
            {isTeamLead && (
              <p className="mt-1 text-sm text-[#5f6b66]">
                Only quantity-tracked internal issues are available for return.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={closeDialog}
            aria-label="Close return dialog"
            className="rounded border border-[#1f3d36] bg-white px-3 py-1 text-sm text-[#1f3d36]"
          >
            Close
          </button>
        </div>

        {(loadError || actionError) && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-3 py-2 text-sm text-[#7a3a24]"
          >
            {actionError || loadError}
          </p>
        )}

        {loading ? (
          <p className="mt-5 text-sm text-[#5f6b66]">Loading return information…</p>
        ) : (
          <div className="mt-5 space-y-6">
            <form onSubmit={submitReturn} className="space-y-4">
              <label className="block text-sm font-medium">
                Issued resource
                <select
                  required
                  value={selectedIssueId}
                  onChange={(event) => {
                    setSelectedIssueId(event.target.value);
                    setReturnQuantity("");
                    setActionError("");
                  }}
                  className="mt-1 w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm"
                  disabled={eligibleIssues.length === 0 || busy}
                >
                  <option value="">Select an issued resource</option>
                  {eligibleIssues.map(({ issue, resource }) => (
                    <option key={issue.issueId} value={issue.issueId}>
                      {resource?.name ?? issue.resourceDescription} ·{" "}
                      {issue.teamName} · {issue.outstandingQuantity} outstanding
                    </option>
                  ))}
                </select>
              </label>
              {selectedIssue && (
                <div className="rounded-lg border border-[#e3e0d8] bg-white p-3 text-sm">
                  <p>
                    <span className="font-medium">Resource:</span>{" "}
                    {selectedIssue.resource?.name}
                  </p>
                  <p>
                    <span className="font-medium">Team:</span>{" "}
                    {selectedIssue.issue.teamName || "—"}
                  </p>
                  <p>
                    <span className="font-medium">Issued:</span>{" "}
                    {selectedIssue.issue.quantity}
                  </p>
                  <p>
                    <span className="font-medium">Outstanding:</span>{" "}
                    {selectedIssue.issue.outstandingQuantity}
                  </p>
                </div>
              )}
              <label className="block text-sm font-medium">
                Quantity to return
                <input
                  required
                  type="number"
                  min={1}
                  max={selectedIssue?.issue.outstandingQuantity}
                  step={1}
                  value={returnQuantity}
                  onChange={(event) => setReturnQuantity(event.target.value)}
                  disabled={!selectedIssue || busy}
                  className="mt-1 w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-sm font-medium">
                Note (optional)
                <textarea
                  rows={3}
                  value={returnNote}
                  onChange={(event) => setReturnNote(event.target.value)}
                  disabled={busy}
                  className="mt-1 w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeDialog}
                  disabled={busy}
                  className="rounded-lg border border-[#1f3d36] bg-white px-4 py-2 text-sm text-[#1f3d36] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || !selectedIssue}
                  className="rounded-lg bg-[#1f3d36] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  {busy ? "Submitting…" : "Submit Return"}
                </button>
              </div>
            </form>

            <section className="space-y-2">
              <h3 className="font-medium">Submitted returns</h3>
              {returnEntries.length === 0 ? (
                <p className="text-sm text-[#5f6b66]">No returns have been submitted.</p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-[#e3e0d8]">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="bg-[#f7f5ef] text-[#5f6b66]">
                      <tr>
                        <th className="p-2">Resource</th>
                        <th className="p-2">Team</th>
                        <th className="p-2">Quantity</th>
                        <th className="p-2">Submitted</th>
                        <th className="p-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {returnEntries.map(({ issue, resource, returned }) => (
                        <tr key={returned.returnId} className="border-t border-[#e3e0d8]">
                          <td className="p-2">{resource?.name ?? issue.resourceDescription}</td>
                          <td className="p-2">{issue.teamName || "—"}</td>
                          <td className="p-2">{returned.quantity}</td>
                          <td className="p-2">{formatDayTime(returned.returnedAt ?? "")}</td>
                          <td className="p-2">{returned.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
        </dialog>
      )}
      {!isTeamLead && inlineOpen && (
        <section
          aria-labelledby="inventory-return-title"
          className="mt-5 space-y-4 rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] p-6 text-[#1f3d36]"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="inventory-return-title" className="text-lg font-semibold">
                {title}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeDialog}
              aria-label="Return to inventory"
              className="rounded border border-[#1f3d36] bg-white px-3 py-1 text-sm text-[#1f3d36]"
            >
              Back to Inventory
            </button>
          </div>

          {(loadError || actionError) && (
            <p
              role="alert"
              className="rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-3 py-2 text-sm text-[#7a3a24]"
            >
              {actionError || loadError}
            </p>
          )}

          {successMessage && (
            <p
              role="status"
              className="rounded-lg border border-[#1f3d36] bg-[#e4ece7] px-3 py-2 text-sm"
            >
              {successMessage}
            </p>
          )}

          {loading ? (
            <p className="text-sm text-[#5f6b66]">Loading return information…</p>
          ) : view === "manager-confirm" && selectedReturn ? (
            <form onSubmit={verifyReturn} className="space-y-4">
              <div className="rounded-lg border border-[#e3e0d8] bg-white p-3 text-sm">
                <p>
                  <span className="font-medium">Resource:</span>{" "}
                  {selectedReturn.resource?.name ??
                    selectedReturn.issue.resourceDescription}
                </p>
                <p>
                  <span className="font-medium">Team:</span>{" "}
                  {selectedReturn.issue.teamName || "—"}
                </p>
                <p>
                  <span className="font-medium">Submitted by:</span>{" "}
                  {selectedReturn.requester || "Team Lead"}
                </p>
                <p>
                  <span className="font-medium">Quantity submitted:</span>{" "}
                  {selectedReturn.returned.quantity}
                </p>
                <p>
                  <span className="font-medium">Submitted:</span>{" "}
                  {formatDayTime(selectedReturn.returned.returnedAt ?? "")}
                </p>
                {selectedReturn.returned.note && (
                  <p>
                    <span className="font-medium">Submission note:</span>{" "}
                    {selectedReturn.returned.note}
                  </p>
                )}
              </div>
              <label className="block text-sm font-medium">
                Condition
                <select
                  required
                  value={condition}
                  onChange={(event) =>
                    setCondition(event.target.value as ReturnCondition)
                  }
                  className="mt-1 w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm"
                  disabled={busy}
                >
                  {CONDITIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium">
                Confirmed quantity (optional)
                <input
                  type="number"
                  min={1}
                  max={selectedReturn.returned.quantity}
                  step={1}
                  value={confirmedQuantity}
                  onChange={(event) => setConfirmedQuantity(event.target.value)}
                  disabled={busy}
                  className="mt-1 w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-sm font-medium">
                Inspection note (optional)
                <textarea
                  rows={3}
                  value={inspectionNote}
                  onChange={(event) => setInspectionNote(event.target.value)}
                  disabled={busy}
                  className="mt-1 w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setView("manager-list");
                    setSelectedReturnId(null);
                    setActionError("");
                  }}
                  disabled={busy}
                  className="rounded-lg border border-[#1f3d36] bg-white px-4 py-2 text-sm text-[#1f3d36] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || selectedReturn.returned.status !== "PENDING"}
                  className="rounded-lg bg-[#1f3d36] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  {busy ? "Confirming…" : "Confirm Return"}
                </button>
              </div>
            </form>
          ) : (
            <section className="space-y-3">
              {returnEntries.length === 0 ? (
                <p className="text-sm text-[#5f6b66]">
                  No return records are available.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-[#e3e0d8]">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-[#f7f5ef] text-[#5f6b66]">
                      <tr>
                        <th className="p-2">Resource</th>
                        <th className="p-2">Team</th>
                        <th className="p-2">Submitted by</th>
                        <th className="p-2">Quantity</th>
                        <th className="p-2">Submitted</th>
                        <th className="p-2">Status</th>
                        <th className="p-2">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {returnEntries.map((entry) => {
                        const quantityTracked = isQuantityTracked(entry);
                        return (
                          <tr
                            key={entry.returned.returnId}
                            className="border-t border-[#e3e0d8]"
                          >
                            <td className="p-2">
                              {entry.resource?.name ??
                                entry.issue.resourceDescription}
                            </td>
                            <td className="p-2">{entry.issue.teamName || "—"}</td>
                            <td className="p-2">{entry.requester || "Team Lead"}</td>
                            <td className="p-2">{entry.returned.quantity}</td>
                            <td className="p-2">
                              {formatDayTime(entry.returned.returnedAt ?? "")}
                            </td>
                            <td className="p-2">{entry.returned.status}</td>
                            <td className="p-2">
                              {entry.returned.status === "PENDING" &&
                              quantityTracked ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => {
                                    setSelectedReturnId(entry.returned.returnId);
                                    setCondition("USABLE");
                                    setConfirmedQuantity("");
                                    setInspectionNote("");
                                    setActionError("");
                                    setSuccessMessage("");
                                    setView("manager-confirm");
                                  }}
                                  className="text-[#9a4a2f] underline disabled:opacity-50"
                                >
                                  Confirm
                                </button>
                              ) : entry.returned.status === "PENDING" ? (
                                <span className="text-[#5f6b66]">
                                  Asset verification unavailable
                                </span>
                              ) : (
                                <span className="text-[#5f6b66]">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </section>
      )}
    </>
  );
}
