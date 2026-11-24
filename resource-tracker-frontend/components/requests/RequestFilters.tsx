"use client";

export type Filters = {
  search: string;
  status: string; // "all" or a request status
  sort: "newest" | "oldest";
};

export const defaultFilters: Filters = {
  search: "",
  status: "all",
  sort: "newest",
};

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "partially_approved", label: "Partially approved" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "queried", label: "Queried" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "cancelled", label: "Cancelled" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

const controlClass =
  "rounded-md border border-gray-800 bg-white px-3 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-teal-950";

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export default function RequestFilters({ filters, onChange }: Props) {
  return (
    <div className="space-y-2">
      <input
        type="search"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        placeholder="Search by ID, item, vendor, department, project..."
        aria-label="Search requests"
        className={`${controlClass} w-full`}
      />

      <div className="flex flex-wrap gap-2">
        <select
          value={filters.status}
          onChange={(e) => onChange({ ...filters, status: e.target.value })}
          aria-label="Filter by status"
          className={controlClass}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <select
          value={filters.sort}
          onChange={(e) => onChange({ ...filters, sort: e.target.value as Filters["sort"] })}
          aria-label="Sort requests"
          className={controlClass}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
