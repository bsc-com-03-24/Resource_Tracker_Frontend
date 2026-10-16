"use client";
import { useState } from "react";
import Link from "next/link";
import { auditTrail, requests, users } from "../../../lib/mock-data";

const RoleLabels: Record<string, string> = {
  team_lead: "Team Lead",
  line_manager: "Line Manager",
  department_manager: "Department Manager",
  managing_director: "Managing Director",
};

const inputbase =
  "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 placeholder:text-stone-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700";

const userById = new Map(users.map((user) => [user.id, user]));
const requestById = new Map(requests.map((request) => [request.id, request]));

type Row = (typeof auditTrail)[number] & {
  userName: string;
  roleLabel: string;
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

function RequestCell({ requestId }: { requestId?: string }) {
  if (!requestId) return <span>-</span>;

  if (!requestById.has(requestId)) {
    return <span>[{requestId}]</span>;
  }

  return (
    <Link
      href={`/requests/${requestId}`}
      className="font-medium text-teal-800 underline hover:text-teal-900"
    >
      {requestId}
    </Link>
  );
}

export default function AuditView() {
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("");

  const rows: Row[] = auditTrail
    .map((entry) => {
      const user = userById.get(entry.userId);

      return {
        ...entry,
        userName: user?.name ?? "Unknown user",
        roleLabel: user ? RoleLabels[user.role] ?? user.role : "-",
      };
    })
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const actions = [...new Set(rows.map((row) => row.action))].sort();

  const searchTerm = query.trim().toLocaleLowerCase();

  const filtered = rows.filter((row) => {
    if (action && row.action !== action) return false;

    if (!searchTerm) return true;

    return [row.userName, row.action, row.requestId ?? "", row.details].some(
      (value) => (value ?? "").toLocaleLowerCase().includes(searchTerm),
    );
  });

  function clearFilters() {
    setQuery("");
    setAction("");
  }

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 sm:max-w-sm">
          <label htmlFor="audit-search" className="text-sm font-medium text-stone-800">
            search
          </label>

          <input
            id="audit-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search user, action or request ID"
            className={inputbase}
          ></input>
        </div>

        <div className="sm:w-56">
          <label htmlFor="audit-action" className="text-sm font-medium text-stone-800">
            Filter
          </label>

          <select
            id="audit-action"
            value={action}
            onChange={(event) => setAction(event.target.value)}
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
        {filtered.length} {filtered.length === 1 ? "record" : "records"}
      </p>

      {filtered.length === 0 ? (
        <div
          role="status"
          className="mt-3 rounded-xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center"
        >
          <h2 className="text-lg font-semibold text-stone-900">No records found</h2>
          <p className="mt-1 text-sm text-stone-600">
            Search using another field or clear the filters
          </p>
        </div>
      ) : (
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
                {filtered.map((row) => {
                  return (
                    <tr key={`${row.id}-${row.timestamp}`} className="align-top">
                      <td className="px-4 py-3 text-sm text-stone-700">
                        {formatDateNTime(row.timestamp)}
                      </td>
                      <td className="px-4 py-3 text-sm text-stone-900">{row.userName}</td>
                      <td className="px-4 py-3 text-sm text-stone-700">{row.roleLabel}</td>
                      <td className="px-4 py-3 text-sm text-stone-700">
                        <span className="inline-flex rounded-full bg-teal-100 px-2 py-1 text-xs font-medium text-teal-800">
                          {row.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-stone-700">
                        <RequestCell requestId={row.requestId} />
                      </td>
                      <td className="px-4 py-3 text-sm text-stone-700">{row.details}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}