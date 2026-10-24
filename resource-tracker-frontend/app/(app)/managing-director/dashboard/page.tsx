import RequestHistory from "@/components/requests/RequestHistory";

export default function OrganisationOverviewPage() {
  return (
    <RequestHistory
      title="Organisation Overview"
      description="Requests across every department."
      basePath="/managing-director/requests"
      compact
      showPriority
    />
  );
}
