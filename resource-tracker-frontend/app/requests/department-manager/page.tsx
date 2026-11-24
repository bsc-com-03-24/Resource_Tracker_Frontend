"use client";

import RequestHistory from "@/components/requests/RequestHistory";
import RoleGate, { Message } from "@/components/requests/RoleGate";
import Link from "next/link";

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
            initialStatus="pending"
            showPriority
            dashboardSummary
            showDateFilters={false}
            tableView
            action={<Link href="/requests/department-manager/issue" className="rounded-lg bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">Issue Resource Request</Link>}
          />
        ) : (
          <Message>Your account has no department yet. Ask an administrator to assign one.</Message>
        )
      }
    </RoleGate>
  );
}
