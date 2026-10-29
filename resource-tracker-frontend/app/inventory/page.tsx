import { Suspense } from 'react';
import InventoryView from './InventoryView';

export const metadata = { title: 'Inventory | Resource Tracker' };

export default function InventoryPage() {
  return (
    <Suspense fallback={null}>
      <InventoryView />
    </Suspense>
  );
}