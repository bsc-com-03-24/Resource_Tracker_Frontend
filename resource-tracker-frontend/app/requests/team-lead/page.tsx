"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Resource } from "@/lib/inventory/types";
import RequestHistory from "@/components/requests/RequestHistory";
import RoleGate from "@/components/requests/RoleGate";
import { useRequestHandoff, useSelectedResources } from "@/components/inventory/useSelectedResources";
import { createRequest } from "@/lib/requestsApi";
import type { RequestInput } from "@/types/request";
import RequestForm from "../RequestForm";

function TeamLeadRequestContent({ user }: { user: Parameters<React.ComponentProps<typeof RoleGate>["children"]>[0] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const selection = useSelectedResources(user.id);
  const handedOff = useRequestHandoff(user.id);
  const [handoffQueue, setHandoffQueue] = useState<Resource[]>([]);
  const displayedResources = handoffQueue.length > 0 ? handoffQueue : selection.selected;
  const activeResource = handoffQueue[0];

  useEffect(() => {
    if (handedOff.length === 0) return;
    // Hydrate the one-time handoff from session storage into this page.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHandoffQueue(handedOff);
    setCreating(true);
  }, [handedOff]);

  function removeResource(id: string) {
    if (handoffQueue.length > 0) {
      const remaining = handoffQueue.filter((resource) => resource.id !== id);
      setHandoffQueue(remaining);
      if (remaining.length === 0) setCreating(false);
      return;
    }
    selection.deselect(id);
  }

  async function handleCreate(input: RequestInput) {
    const created = await createRequest(input);
    if (handoffQueue.length > 0) {
      const remaining = handoffQueue.slice(1);
      setHandoffQueue(remaining);
      if (remaining.length > 0) return;
    }
    router.push(`/dashboard/team-lead?requestSubmitted=${encodeURIComponent(created.id)}`);
  }

  return (
    <div className="space-y-6">
      {displayedResources.length > 0 && (
        <section className="rounded-xl border-2 border-teal-900 bg-teal-50 p-4" aria-labelledby="inventory-handoff">
          <h1 id="inventory-handoff" className="text-xl font-semibold text-teal-950">
            Resources ready for your request
          </h1>
          <p className="mt-1 text-sm text-teal-900">
            These resources were selected from Inventory. Choose one in the request form below to continue.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {displayedResources.map((resource, index) => (
              <li key={resource.id} className="relative rounded-md border border-teal-200 bg-white px-3 py-2 pr-9 text-sm text-stone-800">
                <span className="font-semibold">{resource.name}</span>
                <span className="ml-2 text-stone-500">{resource.available} available</span>
                {handoffQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => removeResource(resource.id)}
                    aria-label={`Remove ${resource.name} from the request queue`}
                    title={`Remove ${resource.name}`}
                    className="absolute right-2 top-1.5 flex size-5 items-center justify-center rounded-full text-base leading-none text-stone-500 hover:bg-red-100 hover:text-red-700"
                  >
                    ×
                  </button>
                )}
                {index === 0 && handoffQueue.length > 1 && (
                  <span className="mt-1 block text-xs text-teal-700">Current request</span>
                )}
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
            key={activeResource?.id ?? "new-request"}
            user={user}
            initial={
              activeResource
                ? {
                  itemDescription: activeResource.name,
                  resourceId: activeResource.id,
                  resourceSource: activeResource.type === "EXTERNAL" ? "external" : activeResource.type === "INTERNAL" ? "internal" : undefined,
                  manufacturer: activeResource.manufacturer,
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
          action={
            <div className="flex flex-wrap gap-3">
              <Link
                href="/requests/resources"
                className="rounded-md border border-gray-400 bg-white px-4 py-2 text-sm hover:bg-gray-50"
              >
                Team resources
              </Link>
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
