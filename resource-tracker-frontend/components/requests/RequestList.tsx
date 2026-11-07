import Link from "next/link";
import type { ResourceRequest } from "@/types/request";
import StatusBadge from "./StatusBadge";

interface Props {
  requests: ResourceRequest[];
  /** Where each request opens (its own details page) */
  hrefFor: (request: ResourceRequest) => string;
  showPriority?: boolean;
  emptyMessage?: string;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function RequestList({
  requests,
  hrefFor,
  showPriority = false,
  emptyMessage = "No requests match your filters.",
}: Props) {
  if (requests.length === 0) {
    return (
      <p className="rounded-xl border border-white bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="space-y-5">
      {requests.map((r) => (
        <li key={r.id}>
          <Link
            href={hrefFor(r)}
            className="block rounded-xl border border-white bg-white p-6 shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-teal-950"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="text-base font-medium text-black">{r.itemDescription}</span>
              <StatusBadge status={r.status} />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              {r.id} · {r.department} · {r.project} · {r.resourceSource === "external" ? "External" : "Internal"}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Qty {r.quantity} · {r.team} · {new Date(r.createdAt).toLocaleDateString()}
              {showPriority && r.priority ? ` · ${cap(r.priority)} priority` : ""}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
