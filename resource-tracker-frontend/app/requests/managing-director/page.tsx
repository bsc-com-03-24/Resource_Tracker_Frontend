"use client";

import RequestHistory from "@/components/requests/RequestHistory";
import RoleGate from "@/components/requests/RoleGate";

// Managing Director: overview of every request in the organisation
export default function ManagingDirectorRequestsPage() {
  return (
    <RoleGate allow="managing_director">
      {() => (
        <RequestHistory
          title="All Requests"
          description="Every request in the organisation. Filter by status, priority, team, department or date."
          basePath="/requests"
          showPriority
          showSummary={false}
          filterLayout="row"
        />
      )}
    </RoleGate>
  );
}
