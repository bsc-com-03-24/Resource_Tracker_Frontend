"use client";

import type { ReactNode } from "react";
import { DEPARTMENTS, PRIORITIES, RequestStatus, STATUS_LABELS } from "@/types/request";

export type OverviewFilterState = {
  search: string;
  status: string; // "all" or a status
  priority: string; // "all", "unset" or a priority
  team: string; // "all" or a team name
  department: string; // "all" or a department name
  from: string; // YYYY-MM-DD or ""
  to: string; // YYYY-MM-DD or ""
  sort: "newest" | "oldest";
};

export const defaultOverviewFilters: OverviewFilterState = {
  search: "",
  status: "all",
  priority: "all",
  team: "all",
  department: "all",
  from: "",
  to: "",
  sort: "newest",
};

const control =
  "rounded-md border border-gray-800 bg-white px-3 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-teal-950";

function Field({
  label,
  children,
  rowLayout = false,
}: {
  label: string;
  children: ReactNode;
  rowLayout?: boolean;
}) {
  return (
    <label
      className={`flex flex-col gap-1 text-xs text-gray-600 ${
        rowLayout ? "min-w-[9rem] flex-1" : ""
      }`}
    >
      {label}
      {children}
    </label>
  );
}

interface Props {
  filters: OverviewFilterState;
  onChange: (filters: OverviewFilterState) => void;
  teams: string[];
  showDepartment: boolean;
  showDateFilters?: boolean;
  layout?: "grid" | "row";
}

export default function OverviewFilters({
  filters,
  onChange,
  teams,
  showDepartment,
  showDateFilters = true,
  layout = "grid",
}: Props) {
  const set = (patch: Partial<OverviewFilterState>) => onChange({ ...filters, ...patch });
  const changed = JSON.stringify(filters) !== JSON.stringify(defaultOverviewFilters);
  const rowLayout = layout === "row";

  return (
    <div className={rowLayout ? "flex flex-wrap items-end gap-2" : "space-y-3"}>
      <input
        type="search"
        value={filters.search}
        onChange={(e) => set({ search: e.target.value })}
        placeholder="Search by ID, item, vendor, department, project..."
        aria-label="Search requests"
        className={`${control} ${rowLayout ? "w-full sm:min-w-56 sm:flex-[2]" : "w-full"}`}
      />

      <div className={rowLayout ? "contents" : "grid grid-cols-2 gap-2 md:grid-cols-4"}>
        <Field label="Status" rowLayout={rowLayout}>
          <select value={filters.status} onChange={(e) => set({ status: e.target.value })} className={control}>
            <option value="all">All statuses</option>
            {(Object.keys(STATUS_LABELS) as RequestStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Priority" rowLayout={rowLayout}>
          <select value={filters.priority} onChange={(e) => set({ priority: e.target.value })} className={control}>
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </option>
            ))}
            <option value="unset">Not set</option>
          </select>
        </Field>

        <Field label="Team" rowLayout={rowLayout}>
          <select value={filters.team} onChange={(e) => set({ team: e.target.value })} className={control}>
            <option value="all">All teams</option>
            {teams.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>

        {showDepartment && (
          <Field label="Department" rowLayout={rowLayout}>
            <select
              value={filters.department}
              onChange={(e) => set({ department: e.target.value })}
              className={control}
            >
              <option value="all">All departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
        )}

        {showDateFilters && (
          <>
            <Field label="From date" rowLayout={rowLayout}>
              <input type="date" value={filters.from} max={filters.to || undefined}
                onChange={(e) => set({ from: e.target.value })} className={control} />
            </Field>

            <Field label="To date" rowLayout={rowLayout}>
              <input type="date" value={filters.to} min={filters.from || undefined}
                onChange={(e) => set({ to: e.target.value })} className={control} />
            </Field>
          </>
        )}

        <Field label="Sort" rowLayout={rowLayout}>
          <select
            value={filters.sort}
            onChange={(e) => set({ sort: e.target.value as OverviewFilterState["sort"] })}
            className={control}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </Field>
      </div>

      {changed && (
        <button
          type="button"
          onClick={() => onChange(defaultOverviewFilters)}
          className="text-sm text-teal-950 underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
