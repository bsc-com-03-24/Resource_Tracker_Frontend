import { ResourceRequest } from "@/types/request";

export default function StatsCards({ requests }: { requests: ResourceRequest[] }) {
  const count = (s: string) => requests.filter((r) => r.status === s).length;
  const stats = [
    { label: "Total", value: requests.length },
    { label: "Pending", value: count("pending") },
    { label: "Under review", value: count("under_review") },
    { label: "Approved", value: count("approved") },
    { label: "Rejected", value: count("rejected") },
    { label: "Queried", value: count("queried") },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
      {stats.map((s) => (
        <div key={s.label} className="rounded-xl border bg-white p-4 shadow-sm border-white">
          <p className="text-sm text-gray-500">{s.label}</p>
          <p className="text-2xl font-semibold text-gray-900">{s.value}</p>
        </div>
      ))}
    </div>
  );
}
