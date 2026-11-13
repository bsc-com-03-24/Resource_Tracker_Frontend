import { ResourceRequest } from "@/types/request";

export default function StatsCards({ requests, selectedStatus, onSelectStatus }: { requests: ResourceRequest[]; selectedStatus?: string; onSelectStatus?: (status: string) => void }) {
  const count = (s: string) => requests.filter((r) => r.status === s).length;
  const stats = [
    { label: "Total", value: requests.length, color: "text-gray-900" },
    { label: "Pending", value: count("pending"), color: "text-yellow-600" },
    { label: "Approved", value: count("approved"), color: "text-green-600" },
    { label: "Rejected", value: count("rejected"), color: "text-red-600" },
    { label: "Queried", value: count("queried"), color: "text-blue-600" },
    { label: "Partially approved", value: count("partially_approved"), color: "text-indigo-600" },
    { label: "Completed", value: count("completed"), color: "text-green-700" },
    { label: "Waitlisted", value: count("waitlisted"), color: "text-orange-600" },
    { label: "Cancelled", value: count("cancelled"), color: "text-gray-500" },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
      {stats.map((s) => {
        const status = s.label === "Total" ? "all" : s.label.toLowerCase().replaceAll(" ", "_");
        return <button key={s.label} type="button" onClick={() => onSelectStatus?.(status)} aria-pressed={selectedStatus === status} className="rounded-xl border bg-white p-4 text-left shadow-sm border-white hover:ring-2 hover:ring-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2">
          <span className="text-sm text-gray-500">{s.label}</span>
          <span className={`block text-2xl font-semibold ${s.color}`}>{s.value}</span>
        </button>;
      })}
    </div>
  );
}
