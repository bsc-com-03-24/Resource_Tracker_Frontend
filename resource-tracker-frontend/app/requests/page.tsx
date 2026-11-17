"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Role } from "@/lib/auth";
import { useCurrentUser } from "@/lib/useCurrentUser";
import PageSkeleton from "@/components/ui/PageSkeleton";

const SLUG: Record<Role, string> = {
  admin: "managing-director",
  team_lead: "team-lead",
  department_manager: "department-manager",
  managing_director: "managing-director",
};

// The sidebar links here. Each person is sent to the page made for their role.
export default function RequestsRedirect() {
  const router = useRouter();
  const { user } = useCurrentUser();

  useEffect(() => {
    if (user) router.replace(`/requests/${SLUG[user.role]}`);
  }, [user, router]);

  return <PageSkeleton />;
}
