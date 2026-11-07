'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import AppShell from '../../components/layout/AppShell';

export default function GlobalAppShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  if (pathname === '/login' || pathname === '/password-setup') {
    return <>{children}</>;
  }

  return <AppShell>{children}</AppShell>;
}