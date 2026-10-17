"use client";

import type { ResourceRequest } from "@/types/request";
import StatusBadge from "./StatusBadge";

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
              className={`w-full rounded-lg border border-white bg-white p-4 text-left shadow-sm hover:bg-gray-50 ${
                selected ? "ring-2 ring-teal-950" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-base text-black">{r.itemDescription}</span>
                <StatusBadge status={r.status} />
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
