import { Suspense } from 'react';
import InventoryView from './InventoryView';
import type { InventoryRole } from '../../lib/inventory/permissions';

export default function RoleInventoryPage({ role }: { role: InventoryRole }) {
  return (
    <Suspense fallback={null}>
      <InventoryView expectedRole={role} />
    </Suspense>
  );
}
