import Link from "next/link";
import RequestHistory from "@/components/requests/RequestHistory";

export default function MyRequestsPage() {
  return (
    <RequestHistory
      title="My Requests"
      description="Every request you have made and where it stands. Open one for the full details."
      basePath="/team-lead/requests"
      filters="basic"
      action={
        <Link href="/team-lead/requests/new" className="rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900">
          + New request
        </Link>
      }
    />
  );
}
