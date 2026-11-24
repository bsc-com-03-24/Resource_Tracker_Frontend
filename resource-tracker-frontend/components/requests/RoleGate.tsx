"use client";

import type { ReactNode } from "react";
import type { Role } from "@/lib/auth";
import { type SessionUser, useCurrentUser } from "@/lib/useCurrentUser";
import PageSkeleton from "@/components/ui/PageSkeleton";

// Decides what is DISPLAYED for the logged-in user (from useCurrentUser).
// Real access control must be enforced on the server.

export function Message({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-white bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
      {children}
    </p>
  );
}

export default function RoleGate({
  allow,
  children,
}: {
  allow: Role;
  children: (user: SessionUser) => ReactNode;
}) {
  const { user, loading } = useCurrentUser();
  if (loading || !user) return <PageSkeleton />;
  if (user.role !== allow) return <Message>This page is not available for your role.</Message>;
  return <>{children(user)}</>;
}
