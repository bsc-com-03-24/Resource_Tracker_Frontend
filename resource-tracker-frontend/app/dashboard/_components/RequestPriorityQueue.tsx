"use client";

import { useState } from "react";
import { Panel, StatusBadge } from "./DashboardUI";

const requests = [
  { id: "REQ-008", title: "Hand-held Scanners", quantity: 6, date: "02 Oct 2026", team: "Logistics Team", department: "Operations", priority: "Urgent" },
  { id: "REQ-001", title: "Laptop", quantity: 2, date: "01 Oct 2026", team: "Development Team", department: "Engineering", priority: "High" },
  { id: "REQ-006", title: "Receipt Printer", quantity: 3, date: "30 Sept 2026", team: "Accounts Team", department: "Finance", priority: "High" },
  { id: "REQ-004", title: "Test Mobile Devices", quantity: 5, date: "03 Oct 2026", team: "QA Team", department: "Engineering", priority: "Medium" },
  { id: "REQ-014", title: "Interview Tablets", quantity: 2, date: "22 Sept 2026", team: "Recruitment Team", department: "Human Resources", priority: "Low" },
];

const selectClass =
  "min-h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-700 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20";

export function RequestPriorityQueue() {
  const [teamFilter, setTeamFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const filteredRequests = requests.filter(
    (request) =>
      (teamFilter === "all" || request.team === teamFilter) &&
      (departmentFilter === "all" || request.department === departmentFilter),
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-3">
        <label className="sr-only" htmlFor="team-filter">Filter by team</label>
        <select
          id="team-filter"
          value={teamFilter}
          onChange={(event) => setTeamFilter(event.target.value)}
          className={selectClass}
        >
          <option value="all">All teams</option>
          {Array.from(new Set(requests.map((request) => request.team))).map((team) => (
            <option key={team} value={team}>{team}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="department-filter">Filter by department</label>
        <select
          id="department-filter"
          value={departmentFilter}
          onChange={(event) => setDepartmentFilter(event.target.value)}
          className={selectClass}
        >
          <option value="all">All departments</option>
          {Array.from(new Set(requests.map((request) => request.department))).map((department) => (
            <option key={department} value={department}>{department}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setTeamFilter("all");
            setDepartmentFilter("all");
          }}
          className="px-2 text-sm font-medium text-teal-800 hover:text-teal-950"
        >
          Clear filters
        </button>
      </div>

      <Panel title="Top requests by priority" id="requests">
        {filteredRequests.length ? (
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {filteredRequests.map((request, index) => (
              <article key={request.id} className="rounded-xl border border-stone-200 p-4 transition hover:border-teal-300 hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-900 text-xs font-bold text-white">{index + 1}</span>
                    <span className="truncate text-sm font-bold text-teal-900">{request.id}</span>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <StatusBadge status={request.priority} />
                    <StatusBadge status="Pending" />
                  </div>
                </div>
                <h3 className="mt-3 font-semibold text-stone-900">{request.title}</h3>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div><p className="uppercase tracking-wide text-stone-500">Quantity</p><p className="mt-1 text-stone-800">{request.quantity}</p></div>
                  <div><p className="uppercase tracking-wide text-stone-500">Needed by</p><p className="mt-1 text-stone-800">{request.date}</p></div>
                  <div><p className="uppercase tracking-wide text-stone-500">Team</p><p className="mt-1 text-stone-800">{request.team}</p></div>
                </div>
                <a
                  href="#history"
                  className="mt-4 flex min-h-9 items-center justify-center gap-2 rounded-lg bg-teal-900 px-3 text-xs font-semibold text-white transition hover:bg-teal-800"
                >
                  Review request
                </a>
              </article>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-stone-500">No requests match these filters.</p>
        )}
      </Panel>
    </>
  );
}
