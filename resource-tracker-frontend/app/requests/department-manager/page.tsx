"use client";

import RequestHistory from "@/components/requests/RequestHistory";
import RoleGate, { Message } from "@/components/requests/RoleGate";

// Department Manager: overview of their own department's requests
export default function DepartmentManagerRequestsPage() {
  return (
    <RoleGate allow="department_manager">
      {(user) =>
        user.department ? (
          <RequestHistory
            title="Department Requests"
            description={`Request history for the ${user.department} department.`}
            basePath="/requests"
            department={user.department}
            showPriority
          />
        ) : (
          <Message>Your account has no department yet. Ask an administrator to assign one.</Message>
        )
      }
    </RoleGate>
  );
}
