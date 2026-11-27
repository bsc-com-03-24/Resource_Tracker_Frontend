
"use client";

import { useCallback, useEffect, useState } from "react";
import RoleGate, { Message } from "@/components/requests/RoleGate";
import {
  createStockIssue,
  getRequest,
  getRequestIssues,
  getRequests,
  type StockIssue,
} from "@/lib/requestsApi";
import {
  fetchResourceAssets,
  fetchResourceRecord,
} from "@/lib/inventory/api";
import type { ResourceAsset, TrackingMethod } from "@/lib/inventory/types";
import type { ResourceRequest } from "@/types/request";

type IssueLine = NonNullable<ResourceRequest["approvedLineItems"]>[number];

type QueueEntry = {
  request: ResourceRequest;
  issues: StockIssue[];
  resourcesById: Record<string, { trackingMethod: TrackingMethod; assets: ResourceAsset[] }>;
};

const ISSUABLE_STATUSES = [
  "approved",
  "partially_approved",
] as const;

function issuedQuantity(issues: StockIssue[], lineItemId: number) {
  return issues
    .filter((issue) => issue.lineItemId === lineItemId)
    .reduce((sum, issue) => sum + issue.quantity, 0);
}

function resourceIdForLine(request: ResourceRequest, lineItemId: number) {
  return request.requestedLineItems?.find(
    (item) => item.lineItemId === lineItemId,
  )?.resourceId ?? "";
}

// Only include approved line items linked to an internal resource.
// External items are excluded until procurement handover tracking is integrated.
function getInternalApprovedLines(request: ResourceRequest): IssueLine[] {
  const requestedItems = request.requestedLineItems ?? [];

  return (request.approvedLineItems ?? []).filter((line) => {
    if (line.lineItemId == null) return false;

    const requestedItem = requestedItems.find(
      (item) => item.lineItemId === line.lineItemId
    );

    return Boolean(requestedItem?.resourceId);
  });
}

function statusLabel(status: string) {
  switch (status) {
    case "partially_approved":
      return "Partially Approved";
    case "waitlisted":
      return "Waitlisted";
    default:
      return "Approved";
  }
}

function IssueQueue() {
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [selectedAssetIds, setSelectedAssetIds] = useState<Record<string, number[]>>({});

  const load = useCallback(async () => {
    setLoadError(null);

    try {
      // Fetch all statuses that the backend permits for issuing.
      const results = await Promise.all(
        ISSUABLE_STATUSES.map((status) =>
          getRequests({ status, size: 100 })
        )
      );

      // Combine results and avoid duplicate requests.
      const uniqueRequests = Array.from(
        new Map(
          results
            .flat()
            .map((request) => [request.id, request])
        ).values()
      );

      const checked = await Promise.all(
        uniqueRequests.map(async (request) => {
          const [freshRequest, issues] = await Promise.all([
            getRequest(request.id),
            getRequestIssues(request.id),
          ]);

          return {
            request: freshRequest ?? request,
            issues,
          };
        })
      );

      const resourceIds = Array.from(new Set(
        checked.flatMap(({ request }) =>
          getInternalApprovedLines(request)
            .map((line) => line.lineItemId == null ? "" : resourceIdForLine(request, line.lineItemId))
            .filter(Boolean),
        ),
      ));
      const resourceDetails = await Promise.all(
        resourceIds.map(async (resourceId) => {
          const resource = await fetchResourceRecord(resourceId);
          const assets = resource.trackingMethod === "INDIVIDUAL"
            ? await fetchResourceAssets(resource.id)
            : [];
          return [resourceId, { trackingMethod: resource.trackingMethod, assets }] as const;
        }),
      );
      const resourcesById = Object.fromEntries(resourceDetails);

      const waiting = checked.filter(({ request, issues }) => {
        if (!ISSUABLE_STATUSES.includes(
          request.status as (typeof ISSUABLE_STATUSES)[number]
        )) {
          return false;
        }

        const lines = getInternalApprovedLines(request);

        return lines.some((line) => {
          if (line.lineItemId == null) return false;

          return (
            issuedQuantity(issues, line.lineItemId) < line.quantity
          );
        });
      });

      setEntries(waiting.map((entry) => ({ ...entry, resourcesById })));
    } catch (cause) {
      setLoadError(
        cause instanceof Error
          ? cause.message
          : "Unable to load requests waiting to be issued."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);

  const issueRequest = async (entry: QueueEntry) => {
    const { request } = entry;

    if (
      busyId ||
      !ISSUABLE_STATUSES.includes(
        request.status as (typeof ISSUABLE_STATUSES)[number]
      )
    ) {
      return;
    }

    const lines = getInternalApprovedLines(request);

    if (
      !lines.length ||
      lines.some(
        (line) =>
          line.lineItemId == null ||
          !Number.isInteger(line.quantity) ||
          line.quantity <= 0
      )
    ) {
      setMessages((prior) => ({
        ...prior,
        [request.id]:
          "This request has missing or invalid approved internal line item information.",
      }));
      return;
    }

    setBusyId(request.id);
    setMessages((prior) => ({ ...prior, [request.id]: "" }));

    const successful: IssueLine[] = [];
    const failed: Array<{ line: IssueLine; reason: string }> = [];

    try {
      // Reconcile immediately before issuing to avoid duplicate handovers.
      const issues = await getRequestIssues(request.id);

      for (const line of lines) {
        const lineId = line.lineItemId as number;
        const already = issuedQuantity(issues, lineId);
        const remaining = line.quantity - already;

        if (remaining <= 0) {
          successful.push(line);
          continue;
        }

        const resourceId = resourceIdForLine(request, lineId);
        const resourceInfo = entry.resourcesById[resourceId];
        let assetIds: number[] | undefined;
        let quantityToIssue = remaining;
        if (resourceInfo?.trackingMethod === "INDIVIDUAL") {
          const availableAssets = resourceInfo.assets.filter(
            (asset) => asset.status === "AVAILABLE",
          );
          const selectionKey = `${request.id}:${lineId}`;
          assetIds = selectedAssetIds[selectionKey] ?? [];
          if (
            assetIds.length === 0 ||
            assetIds.length > remaining ||
            new Set(assetIds).size !== assetIds.length ||
            assetIds.some(
              (assetId) => !availableAssets.some((asset) => asset.id === assetId),
            )
          ) {
            failed.push({
              line,
              reason: `Select between 1 and ${remaining} currently available assets.`,
            });
            continue;
          }
          quantityToIssue = assetIds.length;
        }

        try {
          await createStockIssue(request.id, {
            lineItemId: lineId,
            quantity: quantityToIssue,
            ...(assetIds ? { assetIds } : {}),
          });

          successful.push(line);
        } catch (cause) {
          // The POST may have succeeded despite a lost response.
          // Check issue history before deciding whether it failed.
          try {
            const reconciled = await getRequestIssues(request.id);

            if (issuedQuantity(reconciled, lineId) >= already + quantityToIssue) {
              successful.push(line);
            } else {
              failed.push({
                line,
                reason:
                  cause instanceof Error
                    ? cause.message
                    : "Issuing failed and success could not be confirmed.",
              });
            }
          } catch {
            failed.push({
              line,
              reason:
                "Issuing outcome is uncertain because issue history could not be checked. Retry will reconcile before submitting.",
            });
          }
        }
      }

      const finalIssues = await getRequestIssues(request.id);
      const incomplete = lines.flatMap((line) => {
        if (line.lineItemId == null) return [];
        const left = Math.max(0, line.quantity - issuedQuantity(finalIssues, line.lineItemId));
        return left > 0 ? [`${line.name} (${left} remaining)`] : [];
      });

      if (failed.length) {
        const succeededNames =
          successful.map((line) => line.name).join(", ") || "none";

        const failedNames = failed
          .map(({ line, reason }) => `${line.name} (${reason})`)
          .join("; ");

        setMessages((prior) => ({
          ...prior,
          [request.id]:
            `Partial issue. Successfully issued: ${succeededNames}. ` +
            `Not confirmed: ${failedNames}. Retry will check issue records before submitting remaining quantities.`,
        }));
      } else if (incomplete.length) {
        setMessages((prior) => ({
          ...prior,
          [request.id]: `Issued the selected stock. Remaining approved items: ${incomplete.join(", ")}.`,
        }));
      } else {
        setMessages((prior) => ({
          ...prior,
          [request.id]:
            "All remaining approved internal quantities have been issued successfully.",
        }));
      }

      setSelectedAssetIds((current) =>
        Object.fromEntries(
          Object.entries(current).filter(
            ([key]) => !key.startsWith(`${request.id}:`),
          ),
        ),
      );
      await load();
    } catch (cause) {
      setMessages((prior) => ({
        ...prior,
        [request.id]:
          cause instanceof Error
            ? cause.message
            : "Unable to reconcile issue records. No issuing calls were made.",
      }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">
          Issue Resource Request
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Approved, partially approved and waitlisted requests with
          internal resource quantities still waiting to be issued.
        </p>
      </header>

      {loading && (
        <p className="text-sm text-gray-600">
          Loading eligible requests…
        </p>
      )}

      {loadError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-4 text-sm text-red-800"
        >
          <p>{loadError}</p>
          <button
            className="mt-2 underline"
            onClick={() => {
              setLoading(true);
              void load();
            }}
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !loadError && entries.length === 0 && (
        <Message>
          There are no approved internal resource quantities waiting
          to be issued.
        </Message>
      )}

      {!loading &&
        !loadError &&
        entries.map(({ request, issues, resourcesById }) => {
          const lines = getInternalApprovedLines(request);

          return (
            <article
              key={request.id}
              className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    {request.itemDescription || "Resource request"}
                  </h2>
                  <p className="text-sm text-stone-600">
                    {request.team ||
                      request.department ||
                      "Requesting team"}
                  </p>
                </div>

                <span className="text-sm font-medium text-teal-900">
                  {statusLabel(request.status)}
                </span>
              </div>

              {request.requiredDate && (
                <p className="mt-3 text-sm">
                  Required by {request.requiredDate}
                </p>
              )}

              <h3 className="mt-5 text-sm font-semibold">
                Approved internal items
              </h3>

              <ul className="mt-2 divide-y divide-stone-100">
                {lines.map((item, index) => {
                  const issued =
                    item.lineItemId != null
                      ? issuedQuantity(issues, item.lineItemId)
                      : 0;

                  const displayedIssued = Math.min(
                    item.quantity,
                    issued
                  );

                  const remaining = Math.max(
                    0,
                    item.quantity - issued
                  );
                  const resourceId =
                    item.lineItemId == null
                      ? ""
                      : resourceIdForLine(request, item.lineItemId);
                  const resourceInfo = resourcesById[resourceId];
                  const availableAssets =
                    resourceInfo?.trackingMethod === "INDIVIDUAL"
                      ? resourceInfo.assets.filter((asset) => asset.status === "AVAILABLE")
                      : [];
                  const selectionKey = `${request.id}:${item.lineItemId ?? index}`;
                  const chosenAssetIds =
                    selectedAssetIds[selectionKey] ?? [];

                  return (
                    <li
                      key={item.lineItemId ?? index}
                      className="flex flex-wrap justify-between gap-3 py-3 text-sm"
                    >
                      <span className="font-medium">
                        {item.name}
                      </span>

                      <span className="text-right text-stone-600">
                        Approved: {item.quantity}
                        {" · "}
                        Issued: {displayedIssued}
                        {" · "}
                        <span className="font-semibold text-teal-900">
                          Remaining: {remaining}
                        </span>
                      </span>
                      {resourceInfo?.trackingMethod === "INDIVIDUAL" && remaining > 0 && (
                        <fieldset className="w-full space-y-2 rounded-md bg-stone-50 p-3">
                          <legend className="text-xs font-semibold">
                            Select assets to issue ({chosenAssetIds.length} selected, {remaining} approved units remaining)
                          </legend>
                          {availableAssets.length === 0 ? (
                            <p className="text-xs text-stone-600">No available assets are registered for this resource.</p>
                          ) : availableAssets.map((asset) => {
                            const checked = chosenAssetIds.includes(asset.id);
                            return (
                              <label key={asset.id} className="flex items-center gap-2 text-sm">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={!checked && chosenAssetIds.length >= remaining}
                                  onChange={(event) => setSelectedAssetIds((current) => ({
                                    ...current,
                                    [selectionKey]: event.target.checked
                                      ? [...chosenAssetIds, asset.id]
                                      : chosenAssetIds.filter((id) => id !== asset.id),
                                  }))}
                                />
                                {asset.assetCode}
                                {asset.serialNumber ? ` · ${asset.serialNumber}` : ""}
                              </label>
                            );
                          })}
                        </fieldset>
                      )}
                    </li>
                  );
                })}
              </ul>

              <button
                onClick={() =>
                  void issueRequest({ request, issues, resourcesById })
                }
                disabled={busyId !== null}
                className="mt-5 rounded-lg bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
              >
                {busyId === request.id
                  ? "Issuing…"
                  : "Issue Selected Approved Items"}
              </button>

              {messages[request.id] && (
                <p
                  role="status"
                  className="mt-3 text-sm text-stone-700"
                >
                  {messages[request.id]}
                </p>
              )}
            </article>
          );
        })}
    </div>
  );
}

export default function DepartmentManagerIssuePage() {
  return (
    <RoleGate allow="department_manager">
      {() => <IssueQueue />}
    </RoleGate>
  );
}
