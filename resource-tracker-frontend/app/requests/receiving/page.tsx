"use client";

import Link from "next/link";
import ReturnsQueue from "@/components/requests/ReturnsQueue";
import RoleGate from "@/components/requests/RoleGate";

export default function ReceivingPage() {
  return (
    <RoleGate allow="department_manager">
      {() => (
        <div className="space-y-8">
          <Link href="/requests" className="inline-flex text-sm text-gray-600 hover:text-black">
            ← Back to requests
          </Link>
          <ReturnsQueue />
        </div>
      )}
    </RoleGate>
  );
}
