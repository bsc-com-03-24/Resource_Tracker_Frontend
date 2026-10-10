import type { ReactNode } from 'react';
import AppShell from '@/components/layout/AppShell';

// Shared frame for every logged-in page. Every page under app/(app)/ renders inside it.
// To add auth later: fetch the session here (server side) and pass `user` to AppShell.
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
