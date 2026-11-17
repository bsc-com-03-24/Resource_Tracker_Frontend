'use client';

import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import AppShell from '../../components/layout/AppShell';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { fetchSettings } from '@/lib/settings/api';

export default function GlobalAppShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { user } = useCurrentUser();

  useEffect(() => {
    const applyTheme = () => {
      const theme = window.localStorage.getItem('resource-tracker:theme');
      const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    };
    applyTheme();
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
    colorScheme.addEventListener('change', applyTheme);
    window.addEventListener('resource-tracker:theme-change', applyTheme);
    window.addEventListener('storage', applyTheme);
    return () => {
      window.removeEventListener('resource-tracker:theme-change', applyTheme);
      window.removeEventListener('storage', applyTheme);
      colorScheme.removeEventListener('change', applyTheme);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    let media: MediaQueryList | undefined;
    let onMediaChange: (() => void) | undefined;
    const apply = (theme: 'light' | 'dark' | 'system') => {
      const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    };
    void fetchSettings(user).then((settings) => {
      if (!active) return;
      apply(settings.theme);
      if (settings.theme === 'system') {
        media = window.matchMedia('(prefers-color-scheme: dark)');
        onMediaChange = () => apply('system');
        media.addEventListener('change', onMediaChange);
      }
    });
    return () => {
      active = false;
      if (media && onMediaChange) media.removeEventListener('change', onMediaChange);
    };
  }, [user]);

  if (pathname === '/' || pathname === '/login' || pathname === '/password-setup') {
    return <>{children}</>;
  }

  return <AppShell>{children}</AppShell>;
}
