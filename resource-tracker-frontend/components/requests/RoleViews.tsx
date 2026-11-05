"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { Role } from "@/lib/auth";
import { createRequest } from "@/lib/requestsApi";
import { type SessionUser, useCurrentUser } from "@/lib/useCurrentUser";
import type { RequestInput } from "@/types/request";
import AssignedResources from "./AssignedResources";
import RequestDetailPage from "./RequestDetailPage";
import RequestForm from "./RequestForm";
import RequestHistory from "./RequestHistory";
import ReturnsQueue from "./ReturnsQueue";

// The request pages show what is relevant to whoever is logged in.
// Who that is comes from useCurrentUser (lib/useCurrentUser.ts), same as Inventory.
// NOTE: this only decides what is displayed. Real access control must be enforced on the server.

function Message({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-white bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
      {children}
    </p>
  );
}

function Gate({
  allow,
  children,
}: {
  allow?: Role[];
  children: (user: SessionUser) => ReactNode;
}) {
  const { user, loading } = useCurrentUser();
  if (loading || !user) return <p className="text-sm text-gray-500">Loading...</p>;
  if (allow && !allow.includes(user.role)) {
    return <Message>This page is not available for your role.</Message>;
  }
  return <>{children(user)}</>;
}

function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex text-sm text-gray-600 hover:text-black">
      {children}
    </Link>
  );
}

const secondaryLink =
  "rounded-md border border-gray-400 bg-white px-4 py-2 text-sm hover:bg-gray-50";
const primaryLink = "rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900";

// /requests
export function RequestsHome() {
  return (
    <Gate>
      {(user) => {
        switch (user.role) {
          case "member":
            return (
              <RequestHistory
                title="My Requests"
                description="Your requests and their current status."
                basePath="/requests"
                filters="basic"
              />
            );
          case "team_lead":
            return (
              <RequestHistory
                title="My Requests"
                description="Every request you have made and where it stands. Open one for the full details."
                basePath="/requests"
                filters="basic"
                action={
                  <div className="flex flex-wrap gap-3">
                    <Link href="/requests/resources" className={secondaryLink}>
                      Team resources
                    </Link>
                    <Link href="/requests/new" className={primaryLink}>
                      + New request
                    </Link>
                  </div>
                }
              />
            );
          case "line_manager":
            return (
              <RequestHistory
                title="Request Review"
                description="Pending requests are shown first. Open one to set a priority, approve or reject it. Change the status filter to see past decisions."
                basePath="/requests"
                initialStatus="pending"
                showPriority
                action={
                  <Link href="/requests/receiving" className={secondaryLink}>
                    Receiving
                  </Link>
                }
              />
            );
          case "department_manager":
            if (!user.department) {
              return <Message>Your account has no department yet. Ask an administrator to assign one.</Message>;
            }
            return (
              <RequestHistory
                title="Department Requests"
                description={`Request history for the ${user.department} department.`}
                basePath="/requests"
                department={user.department}
                showPriority
              />
            );
          case "managing_director":
            return (
              <RequestHistory
                title="All Requests"
                description="Every request in the organisation. Filter by status, priority, team, department or date."
                basePath="/requests"
                showPriority
              />
            );
        }
      }}
    </Gate>
  );
}

// /requests/new (Team Lead)
export function NewRequestView() {
  const router = useRouter();

  async function handleCreate(input: RequestInput) {
    const created = await createRequest(input);
    router.push(`/requests/${created.id}`);
  }

  return (
    <Gate allow={["team_lead"]}>
      {(user) => (
        <div className="space-y-8">
          <BackLink href="/requests">← Back to my requests</BackLink>
          <h1 className="text-2xl font-semibold">New Request</h1>
          <RequestForm
            // TODO: the team should come from the user's profile too
            initial={{ department: user.department ?? "", team: "Development Team" }}
            submitLabel="Submit Request"
            onSubmit={handleCreate}
            onCancel={() => router.push("/requests")}
          />
        </div>
      )}
    </Gate>
  );
}

// /requests/resources (Team Lead)
export function TeamResourcesView() {
  return (
    <Gate allow={["team_lead"]}>
      {() => (
        <div className="space-y-8">
          <BackLink href="/requests">← Back to my requests</BackLink>
          <AssignedResources />
        </div>
      )}
    </Gate>
  );
}

// /requests/receiving (Line Manager)
export function ReceivingView() {
  return (
    <Gate allow={["line_manager"]}>
      {() => (
        <div className="space-y-8">
          <BackLink href="/requests">← Back to requests</BackLink>
          <ReturnsQueue />
        </div>
      )}
    </Gate>
  );
}

// /requests/[id]
export function RequestDetailView({ id }: { id: string }) {
  return (
    <Gate>
      {(user) =>
        user.role === "department_manager" && !user.department ? (
          <Message>Your account has no department yet. Ask an administrator to assign one.</Message>
        ) : (
          <RequestDetailPage
            id={id}
            role={user.role}
            department={user.role === "department_manager" ? user.department : undefined}
          />
        )
      }
    </Gate>
  );
}
