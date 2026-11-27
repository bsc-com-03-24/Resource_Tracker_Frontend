"use client";

import { useEffect, useState } from "react";
import RequestHistory from "@/components/requests/RequestHistory";
import RoleGate, { Message } from "@/components/requests/RoleGate";
import { getTeams } from "@/app/api/teamsApi";
import type { SessionUser } from "@/lib/useCurrentUser";
import Link from "next/link";

function DepartmentManagerRequestHistory({ user }: { user: SessionUser }) {
  const [teamFilterOptions, setTeamFilterOptions] = useState<
    Array<{ id: number; name: string }> | undefined
  >();

  useEffect(() => {
    if (typeof user.departmentId !== "number") return;
    let cancelled = false;
    const filters = { departmentId: user.departmentId, size: 100 };
    getTeams({ ...filters, page: 0 })
      .then(async (firstPage) => {
        const remainingPages = await Promise.all(
          Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) =>
            getTeams({ ...filters, page: index + 1 }),
          ),
        );
        if (cancelled) return;
        setTeamFilterOptions(
          [firstPage, ...remainingPages].flatMap((page) =>
            page.content.map(({ id, name }) => ({ id, name })),
          ),
        );
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          console.error("Could not load Department Manager team filters.", error);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user.departmentId]);

  return (
    <RequestHistory
      title="Department Requests"
      description={`Request history for the ${user.department} department.`}
      basePath="/requests"
      department={user.department}
      showPriority
      showSummary={false}
      dashboardSummary
      showDateFilters={false}
      showTeam={false}
      tableView
      serverPagination
      teamFilterOptions={teamFilterOptions}
      action={
        <Link
          href="/requests/department-manager/issue"
          className="rounded-lg bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Issue Resource Request
        </Link>
      }
    />
  );
}

// Department Manager: overview of their own department's requests
export default function DepartmentManagerRequestsPage() {
  return (
    <RoleGate allow="department_manager">
      {(user) =>
        user.department ? (
          <DepartmentManagerRequestHistory user={user} />
        ) : (
          <Message>Your account has no department yet. Ask an administrator to assign one.</Message>
        )
      }
    </RoleGate>
  );
}
