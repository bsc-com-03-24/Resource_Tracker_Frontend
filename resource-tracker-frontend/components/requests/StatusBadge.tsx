import { RequestStatus } from "@/types/request";

const styles: Record<RequestStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  queried: "bg-blue-100 text-blue-800",
  cancelled: "bg-gray-200 text-gray-700",
  fulfilled: "bg-emerald-100 text-emerald-800",
};

export default function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${styles[status]}`}>
      {status}
    </span>
  );
}
