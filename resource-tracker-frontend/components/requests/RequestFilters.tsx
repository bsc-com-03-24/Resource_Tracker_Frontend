import { DEPARTMENTS, Priority, RequestStatus } from "@/types/request";

export type SortKey = "newest" | "oldest" | "priority" | "price";

export interface Filters {
  search: string;
  status: "all" | RequestStatus;
  priority: "all" | Priority;
  department: "all" | string;
  sort: SortKey;
}

export const defaultFilters: Filters = {
  search: "",
  status: "all",
  priority: "all",
  department: "all",
  sort: "newest",
};

interface Props {
  filters: Filters;
  onChange: (f: Filters) => void;
}

export default function RequestFilters({ filters, onChange }: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    onChange({ ...filters, [key]: value });

  const select = "rounded-md border px-3 py-2 text-sm";

  return (
    <div className="space-y-2">
      <input
        type="text"
        placeholder="Search by ID, item, vendor, department, project..."
        value={filters.search}
        onChange={(e) => set("search", e.target.value)}
        className="w-full rounded-md border px-3 py-2 text-sm"
      />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <select className={select} value={filters.status} onChange={(e) => set("status", e.target.value as Filters["status"])}>
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="queried">Queried</option>
          <option value="cancelled">Cancelled</option>
          <option value="fulfilled">Fulfilled</option>
        </select>
        <select className={select} value={filters.priority} onChange={(e) => set("priority", e.target.value as Filters["priority"])}>
          <option value="all">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <select className={select} value={filters.department} onChange={(e) => set("department", e.target.value)}>
          <option value="all">All departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select className={select} value={filters.sort} onChange={(e) => set("sort", e.target.value as SortKey)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="priority">Highest priority</option>
          <option value="price">Highest total cost</option>
        </select>
      </div>
    </div>
  );
}
