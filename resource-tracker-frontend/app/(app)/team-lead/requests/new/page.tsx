"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import RequestForm from "@/components/requests/RequestForm";
import { createRequest } from "@/lib/requestsApi";
import type { RequestInput } from "@/types/request";

// TODO: replace with the logged-in user's department and team once auth exists
const currentUser = { department: "Engineering", team: "Development Team" };

export default function NewRequestPage() {
  const router = useRouter();

  async function handleCreate(input: RequestInput) {
    const created = await createRequest(input);
    router.push(`/team-lead/requests/${created.id}`);
  }

  return (
    <div className="space-y-8">
      <Link href="/team-lead/requests" className="inline-flex text-sm text-gray-600 hover:text-black">
        ← Back to my requests
      </Link>
      <h1 className="text-2xl font-semibold">New Request</h1>
      <RequestForm
        initial={currentUser}
        submitLabel="Submit Request"
        onSubmit={handleCreate}
        onCancel={() => router.push("/team-lead/requests")}
      />
    </div>
  );
}
