
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAuditEntries } from "@/lib/audit/api";

type AuditEntry = {
  id: string | number;
  occurredAt: string;
  actorId: string | number | null;
  actorRole: string;
  action: string;
  itemType: string | null;
  itemId: string | number | null;
  comment: string | null;
  changedFields: string | null;
  previousState: string | null;
  newState: string | null;
};

type AuditPageResponse = {
  content: AuditEntry[];
  totalElements: number;
  totalPages: number;
  number: number;
  first: boolean;
  last: boolean;
};

const inputbase =
  "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 placeholder:text-stone-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700";

const RoleLabels: Record<string, string> = {
  ADMIN: "Administrator",
  MANAGING_DIRECTOR: "Managing Director",
  DEPARTMENT_MANAGER: "Department Manager",
  TEAM_LEAD: "Team Lead",
  MEMBER: "Member",
  ANONYMOUS: "Anonymous",
};

function formatDateNTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function formatJson(value: string | null): string {
  if (!value) return "";

  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

function getDetails(entry: AuditEntry): string {
  const details: string[] = [];

  if (entry.comment) {
    details.push(entry.comment);
  }

  if (entry.changedFields) {
    try {
      const fields: unknown = JSON.parse(entry.changedFields);

      if (Array.isArray(fields)) {
        details.push(`Changed: ${fields.join(", ")}`);
      } else {
        details.push(`Changed fields: ${entry.changedFields}`);
      }
    } catch {
      details.push(`Changed fields: ${entry.changedFields}`);
    }
  }

  if (entry.previousState || entry.newState) {
    if (entry.previousState) {
      details.push(`Before: ${formatJson(entry.previousState)}`);
    }

    if (entry.newState) {
      details.push(`After: ${formatJson(entry.newState)}`);
    }
  }

  return details.join("\n") || "-";
}

function RequestCell({ entry }: { entry: AuditEntry }) {
  if (entry.itemType !== "REQUEST" || !entry.itemId) {
    return <span>-</span>;
  }

  return (
    <Link
      href={`/requests/${entry.itemId}`}
      className="font-medium text-teal-800 underline hover:text-teal-900"
    >
      {entry.itemId}
    </Link>
  );
}

export default function AuditView() {
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(0);
  const [auditData, setAuditData] = useState<AuditPageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const pageSize = 20;

  useEffect(() => {
    let active = true;

    async function loadAuditEntries() {
      setLoading(true);
      setError("");

      try {
        const result = await getAuditEntries({
          page,
          size: pageSize,
          action: action || undefined,
        });

        if (active) {
          setAuditData(result);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "An unexpected error occurred.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAuditEntries();

    return () => {
      active = false;
    };
  }, [page, action]);

  const rows = auditData?.content ?? [];

  const actions = [...new Set(rows.map((row) => row.action))].sort();

  const searchTerm = query.trim().toLocaleLowerCase();

  const filtered = rows.filter((row) => {
    if (!searchTerm) return true;

    const userName =
      row.actorId === null
        ? "anonymous"
        : `user ${row.actorId}`;

    const roleLabel =
      RoleLabels[row.actorRole] ?? row.actorRole;

    const details = getDetails(row);

    return [
      userName,
      roleLabel,
      row.action,
      row.itemType,
      row.itemId,
      details,
    ].some((value) =>
      String(value ?? "").toLocaleLowerCase().includes(searchTerm),
    );
  });

  function clearFilters() {
    setQuery("");
    setAction("");
    setPage(0);
  }

  function changeAction(value: string) {
    setAction(value);
    setPage(0);
  }

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 sm:max-w-sm">
          <label
            htmlFor="audit-search"
            className="text-sm font-medium text-stone-800"
          >
            Search
          </label>

          <input
            id="audit-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search user, action or item ID"
            className={inputbase}
          />
        </div>

        <div className="sm:w-56">
          <label
            htmlFor="audit-action"
            className="text-sm font-medium text-stone-800"
          >
            Action
          </label>

          <select
            id="audit-action"
            value={action}
            onChange={(event) => changeAction(event.target.value)}
            className={inputbase}
          >
            <option value="">All actions</option>

            {actions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={clearFilters}
          disabled={!query && !action}
          className="rounded-md border border-stone-300 bg-white px-4 py-2 text-base font-medium text-stone-800 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Clear the filter
        </button>
      </div>

      <p className="mt-4 text-sm text-stone-600" aria-live="polite">
        {loading
          ? "Loading audit records..."
          : `${filtered.length} displayed on this page of ${auditData?.totalElements ?? 0} total records`}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <p className="font-semibold">Unable to load audit records</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      {loading && (
        <div className="mt-4 rounded-xl border border-stone-200 bg-white px-6 py-12 text-center text-sm text-stone-600">
          Loading audit records...
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div
          role="status"
          className="mt-3 rounded-xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center"
        >
          <h2 className="text-lg font-semibold text-stone-900">
            No records found
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Search using another field or clear the filters.
          </p>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-stone-200">
              <thead className="bg-stone-50">
                <tr className="text-left text-sm font-semibold text-stone-700">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-stone-100">
                {filtered.map((row) => (
                  <tr key={row.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-stone-700">
                      {formatDateNTime(row.occurredAt)}
                    </td>

                    <td className="px-4 py-3 text-sm text-stone-900">
                      {row.actorId === null
                        ? "Anonymous"
                        : `User #${row.actorId}`}
                    </td>

                    <td className="px-4 py-3 text-sm text-stone-700">
                      {RoleLabels[row.actorRole] ?? row.actorRole}
                    </td>

                    <td className="px-4 py-3 text-sm text-stone-700">
                      <span className="inline-flex rounded-full bg-teal-100 px-2 py-1 text-xs font-medium text-teal-800">
                        {row.action}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-sm text-stone-700">
                      <RequestCell entry={row} />
                    </td>

                    <td className="max-w-md whitespace-pre-wrap break-words px-4 py-3 text-sm text-stone-700">
                      {getDetails(row)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !error && auditData && auditData.totalPages > 0 && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-stone-600">
            Page {auditData.number + 1} of {auditData.totalPages}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => current - 1)}
              disabled={auditData.first}
              className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>

            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={auditData.last}
              className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
