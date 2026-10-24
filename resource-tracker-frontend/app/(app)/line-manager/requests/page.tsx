import RequestHistory from "@/components/requests/RequestHistory";

export default function RequestHistoryPage() {
  return (
    <RequestHistory
      title="Request History"
      description="Every request assigned to you, including past decisions."
      basePath="/line-manager/requests"
      showPriority
    />
  );
}
