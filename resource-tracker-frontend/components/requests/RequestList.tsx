"use client";

import type { ResourceRequest } from "@/types/request";

const BADGE: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  queried: "bg-blue-100 text-blue-800",
  cancelled: "bg-gray-200 text-gray-700",
  draft: "bg-gray-200 text-gray-700",
};

function label(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

interface Props {
  requests: ResourceRequest[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function RequestList({ requests, selectedId, onSelect }: Props) {
  if (requests.length === 0) {
    return (
      <p className="rounded-lg border border-white bg-white p-6 text-center text-sm text-gray-500 shadow-sm">
        No requests match your filters.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {requests.map((r) => {
        const selected = r.id === selectedId;
        return (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onSelect(r.id)}
              aria-pressed={selected}
              className={`w-full rounded-lg border border-white bg-white p-4 text-left hover:bg-gray-50 ${
                selected ? "ring-2 ring-teal-950" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-base text-black">{r.itemDescription}</span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs ${
                    BADGE[r.status] ?? "bg-gray-200 text-gray-700"
                  }`}
                >
                  {label(r.status)}
                </span>
              </div>
              <p className="mt-1 text-sm text-gray-500">
                {r.id} · {r.department} · {r.project}
              </p>
              <p className="text-sm text-gray-500">
                Qty {r.quantity} · {new Date(r.createdAt).toLocaleDateString()}
              </p>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
