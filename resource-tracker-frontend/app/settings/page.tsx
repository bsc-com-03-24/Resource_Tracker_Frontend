import { Suspense } from 'react';
import SettingsView from './SettingsView';

export const metadata = { title: 'Settings | Resource Tracker' };

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsView />
    </Suspense>
  );
}
