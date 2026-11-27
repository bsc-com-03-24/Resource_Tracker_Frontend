"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Resource } from "@/lib/inventory/types";
import RequestHistory from "@/components/requests/RequestHistory";
import RoleGate from "@/components/requests/RoleGate";
import {
  getAddedRequestResourcesKey,
  getRequestHandoffKey,
  saveRequestHandoff,
  useRequestHandoff,
  useSelectedResources,
} from "@/components/inventory/useSelectedResources";
import { createRequest } from "@/lib/requestsApi";
import { reconcileAddedRequestResourceIds } from "@/lib/requestHandoff";
import { createRequestReviewSnapshot, requestReviewSnapshotKey } from "@/lib/requestReviewSnapshot";
import type { RequestInput } from "@/types/request";
import RequestForm from "../RequestForm";

function TeamLeadRequestContent({ user }: { user: Parameters<React.ComponentProps<typeof RoleGate>["children"]>[0] }) {
  const router = useRouter();
  const selection = useSelectedResources(user.id);
  const { resources: handedOff, loaded: handoffLoaded } = useRequestHandoff(user.id);
  const primaryTeamId = user.teamIds?.[0];
  const primaryTeamName =
    user.teams?.find((team) => team.id === primaryTeamId)?.name ??
    (primaryTeamId === undefined ? user.teams?.[0]?.name : undefined);
  const draftStorageKey = `request-form-draft:${user.id}`;
  const [creating, setCreating] = useState(false);
  const [handoffQueue, setHandoffQueue] = useState<Resource[]>([]);
  const [addedHandoffIds, setAddedHandoffIds] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    return reconcileAddedRequestResourceIds(
      window.sessionStorage.getItem(getAddedRequestResourcesKey(user.id)),
      window.sessionStorage.getItem(draftStorageKey),
    );
  });
  const displayedResources =
    handoffQueue.length > 0
      ? handoffQueue.filter((resource) => !addedHandoffIds.has(resource.id))
      : selection.selected;
  const activeResource = displayedResources[0];

  useEffect(() => {
    if (handedOff.length === 0) return;
    // Hydrate the one-time handoff from session storage into this page.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHandoffQueue(handedOff);
    if (
      handedOff.length > 0 ||
      Boolean(window.sessionStorage.getItem(draftStorageKey))
    ) {
      setCreating(true);
    }
  }, [draftStorageKey, handedOff, handoffLoaded]);

  function removeResource(id: string) {
    if (handoffQueue.length > 0) {
      const remaining = handoffQueue.filter((resource) => resource.id !== id);
      setHandoffQueue(remaining);
      saveRequestHandoff(user.id, remaining);
      setAddedHandoffIds((added) => {
        const next = new Set(added);
        next.delete(id);
        window.sessionStorage.setItem(
          getAddedRequestResourcesKey(user.id),
          JSON.stringify([...next]),
        );
        return next;
      });
      return;
    }
    selection.deselect(id);
  }

  async function handleCreate(input: RequestInput) {
    const created = await createRequest(input);
    window.localStorage.setItem(
      requestReviewSnapshotKey(created.id),
      JSON.stringify(createRequestReviewSnapshot(input, created)),
    );
    setHandoffQueue([]);
    saveRequestHandoff(user.id, []);
    setAddedHandoffIds(new Set());
    window.sessionStorage.removeItem(getAddedRequestResourcesKey(user.id));
    router.push(`/dashboard/team-lead?requestSubmitted=${encodeURIComponent(created.id)}`);
  }

  return (
    <div className="space-y-6">
      {displayedResources.length > 0 && (
        <section className="rounded-xl border-2 border-teal-900 bg-teal-50 p-4" aria-labelledby="inventory-handoff">
          <h1 id="inventory-handoff" className="text-xl font-semibold text-teal-950">
            Selected inventory resources
          </h1>
          <p className="mt-1 text-sm text-teal-900">
            The first resource is loaded in the form below. After adding each resource, the next selected inventory resource will be loaded automatically.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {displayedResources.map((resource) => (
              <li key={resource.id} className="relative rounded-md border border-teal-200 bg-white px-3 py-2 pr-9 text-sm text-stone-800">
                <span className="font-semibold">{resource.name}</span>
                <span className="ml-2 text-stone-500">{resource.available} available</span>
                <button
                  type="button"
                  onClick={() => removeResource(resource.id)}
                  aria-label={`Remove ${resource.name} from the request queue`}
                  title={`Remove ${resource.name}`}
                  className="absolute right-2 top-1.5 flex size-5 items-center justify-center rounded-full text-base leading-none text-stone-500 hover:bg-red-100 hover:text-red-700"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          {!creating && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="mt-4 rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900"
            >
              Start a request
            </button>
          )}
        </section>
      )}

      {creating ? (
        <div className="space-y-8">
          <button
            onClick={() => setCreating(false)}
            className="inline-flex text-sm text-gray-600 hover:text-black"
          >
            ← Back to my requests
          </button>
          <h1 className="text-2xl font-semibold">New Request</h1>
          <RequestForm
            user={user}
            queuedResources={displayedResources}
            draftStorageKey={draftStorageKey}
            onQueuedResourceAdded={(resourceId) => {
              if (handoffQueue.length === 0) {
                selection.deselect(resourceId);
                return;
              }
              setAddedHandoffIds((added) => {
                const next = new Set(added).add(resourceId);
                window.sessionStorage.setItem(
                  getAddedRequestResourcesKey(user.id),
                  JSON.stringify([...next]),
                );
                return next;
              });
            }}
            initial={
              activeResource
                ? {
                  itemDescription: activeResource.name,
                  resourceId: activeResource.id,
                  resourceSource: activeResource.type === "EXTERNAL" ? "external" : activeResource.type === "INTERNAL" ? "internal" : undefined,
                  manufacturer: activeResource.manufacturer,
                  vendorId: activeResource.preferredVendorId ? String(activeResource.preferredVendorId) : "",
                  department: user.department ?? "",
                  teamId: String(user.teamIds?.[0] ?? ""),
                }
                : undefined
            }
            submitLabel="Submit Request"
            onSubmit={handleCreate}
            onCancel={() => setCreating(false)}
          />
        </div>
      ) : (
        <RequestHistory
          title="My Requests"
          description="Every request you have made and where it stands. Open one for the full details."
          basePath="/requests"
          filters="basic"
          showSummary={false}
          tableView
          fallbackTeamId={primaryTeamId}
          fallbackTeamName={primaryTeamName}
          action={
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setCreating(true)}
                className="rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900"
              >
                + New request
              </button>
            </div>
          }
        />
      )}
    </div>
  );
}

// Team Lead: make a request, and see the history of their requests
export default function TeamLeadRequestsPage() {
  return <RoleGate allow="team_lead">{(user) => <TeamLeadRequestContent user={user} />}</RoleGate>;
}
