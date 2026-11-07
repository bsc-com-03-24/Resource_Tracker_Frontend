"use client";

import Link from "next/link";
import RequestHistory from "@/components/requests/RequestHistory";
import RoleGate from "@/components/requests/RoleGate";

// Line Manager: request history, with approve, reject and priority on each request
export default function LineManagerRequestsPage() {
  return (
    <RoleGate allow="department_manager">
      {() => (
        <RequestHistory
          title="Request Review"
          description="Pending requests are shown first. Open one to set a priority, approve or reject it. Change the status filter to see past decisions."
          basePath="/requests"
          initialStatus="pending"
          showPriority
          action={
            <Link
              href="/requests/receiving"
              className="rounded-md border border-gray-400 bg-white px-4 py-2 text-sm hover:bg-gray-50"
            >
              Receiving
            </Link>
          }
        />
      )}
    </RoleGate>
  );
}
