import { ResourceRequest } from "@/types/request";

export default function StatsCards({ requests }: { requests: ResourceRequest[] }) {
  const count = (s: string) => requests.filter((r) => r.status === s).length;
  const stats = [
    { label: "Total", value: requests.length, color: "text-gray-900" },
    { label: "Pending", value: count("pending"), color: "text-yellow-600" },
    { label: "Under review", value: count("under_review"), color: "text-purple-600" },
    { label: "Approved", value: count("approved"), color: "text-green-600" },
    { label: "Rejected", value: count("rejected"), color: "text-red-600" },
    { label: "Queried", value: count("queried"), color: "text-blue-600" },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
      {stats.map((s) => (
        <div key={s.label} className="rounded-xl border bg-white p-5 shadow-sm border-white">
          <p className="text-sm text-gray-500">{s.label}</p>
          <p className={`text-2xl font-semibold ${s.color}`}>{s.value}</p>
        </div>
      ))}
    </div>
  );
}
