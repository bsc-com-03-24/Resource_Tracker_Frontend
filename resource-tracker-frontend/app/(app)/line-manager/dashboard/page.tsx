import RequestHistory from "@/components/requests/RequestHistory";

export default function PendingApprovalsPage() {
  return (
    <RequestHistory
      title="Pending Approvals"
      description="Requests waiting for your review. Open one to set a priority, approve or reject it."
      basePath="/line-manager/requests"
      initialStatus="pending"
      showPriority
    />
  );
}
