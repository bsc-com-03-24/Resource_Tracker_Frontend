"use client";

import { useCurrentUser } from "@/lib/useCurrentUser";
import RequestDetailPage from "./RequestDetailPage";
import { Message } from "./RoleGate";

export default function RequestDetailView({ id }: { id: string }) {
  const { user, loading } = useCurrentUser();
  if (loading || !user) return <p className="text-sm text-gray-500">Loading...</p>;
  if (user.role === "department_manager" && !user.department) {
    return <Message>Your account has no department yet. Ask an administrator to assign one.</Message>;
  }
  return <RequestDetailPage id={id} user={user} />;
}
