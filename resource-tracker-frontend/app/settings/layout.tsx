import type { ReactNode } from 'react';

// The Settings page is standalone: it has no sidebar or shared header.
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
