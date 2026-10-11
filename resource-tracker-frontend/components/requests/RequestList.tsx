import { ResourceRequest } from "@/types/request";
import StatusBadge from "./StatusBadge";

interface Props {
  requests: ResourceRequest[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function RequestList({ requests, selectedId, onSelect }: Props) {
  if (requests.length === 0) {
    return (
      <p className="rounded-lg border bg-white p-6 text-center text-sm text-gray-500">
        No requests found.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {requests.map((r) => (
        <li key={r.id}>
          <button
            onClick={() => onSelect(r.id)}
            className={`w-full rounded-lg border bg-white p-4 text-left shadow-sm hover:border-blue-400 ${
              selectedId === r.id ? "border-blue-500 ring-1 ring-blue-500" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{r.itemDescription}</span>
              <StatusBadge status={r.status} />
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {r.id} · {r.department} · {r.project}
            </p>
            <p className="text-sm text-gray-500">
              Qty {r.quantity} · <span className="capitalize">{r.priority}</span> priority ·{" "}
              {new Date(r.createdAt).toLocaleDateString()}
            </p>
          </button>
        </li>
      ))}
    </ul>
  );
}
