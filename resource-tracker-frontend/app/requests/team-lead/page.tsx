"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import RequestHistory from "@/components/requests/RequestHistory";
import RoleGate from "@/components/requests/RoleGate";
import { createRequest } from "@/lib/requestsApi";
import type { RequestInput } from "@/types/request";
import RequestForm from "../RequestForm";

// Team Lead: make a request, and see the history of their requests
export default function TeamLeadRequestsPage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  async function handleCreate(input: RequestInput) {
    const created = await createRequest(input);
    router.push(`/requests/${created.id}`);
  }

  return (
    <RoleGate allow="team_lead">
      {(user) =>
        creating ? (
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
        )
      }
    </RoleGate>
  );
}
