import RequestHistory from "@/components/requests/RequestHistory";

export default function AllRequestsPage() {
  return (
    <RequestHistory
      title="All Requests"
      description="Every request in the organisation. Filter by status, priority, team, department or date."
      basePath="/managing-director/requests"
      showPriority
    />
  );
}
