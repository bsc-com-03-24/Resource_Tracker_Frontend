"use client";

import Link from "next/link";
import AssignedResources from "@/components/requests/AssignedResources";
import RoleGate from "@/components/requests/RoleGate";

export default function TeamResourcesPage() {
  return (
    <RoleGate allow="team_lead">
      {() => (
        <div className="space-y-8">
          <Link href="/requests" className="inline-flex text-sm text-gray-600 hover:text-black">
            ← Back to my requests
          </Link>
          <AssignedResources />
        </div>
      )}
    </RoleGate>
  );
}
