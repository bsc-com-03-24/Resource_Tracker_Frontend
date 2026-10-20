import ReviewQueue from "@/components/requests/ReviewQueue";

export default function PendingApprovalsPage() {
  return <ReviewQueue title="Pending Approvals" initialStatus="pending" />;
}
