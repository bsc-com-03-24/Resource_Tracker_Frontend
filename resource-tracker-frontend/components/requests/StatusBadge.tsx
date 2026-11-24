import { RequestStatus, STATUS_LABELS } from "@/types/request";

const STYLES: Record<RequestStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  queried: "bg-blue-100 text-blue-800",
  waitlisted: "bg-yellow-100 text-yellow-800",
  cancelled: "bg-gray-200 text-gray-700",
  partially_approved: "bg-amber-100 text-amber-800",
  completed: "bg-teal-100 text-teal-800",
};

export default function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
