import { Suspense, type ReactNode } from 'react';
import AppShell from '../../components/AppShell';

export default function InventoryLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
