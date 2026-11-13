'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { inventoryRole } from '../../lib/inventory/permissions';
import { useCurrentUser } from '../../lib/useCurrentUser';

function pathForRole(role: ReturnType<typeof inventoryRole>): string {
  return role === 'team_lead'
    ? '/inventory/team-lead'
    : role === 'department_manager'
      ? '/inventory/department-manager'
      : '/inventory/managing-director';
}

export default function InventoryRedirect() {
  const router = useRouter();
  const { user, loading } = useCurrentUser();

  useEffect(() => {
    if (!loading && user) {
      router.replace(user.role === 'admin' ? '/dashboard/Admin' : pathForRole(inventoryRole(user.role)));
    }
  }, [loading, router, user]);

  return <p className="p-8 text-[#5f6b66]">Loading inventory...</p>;
}
