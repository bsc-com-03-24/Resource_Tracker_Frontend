import type { Resource } from './types';

// A resource is low when the available quantity is at or below its reorder level.
// Confirm this rule with the team (the issue does not define a threshold).
export function isLowStock(r: Resource): boolean {
  return r.type === 'INTERNAL' && (r.status.toUpperCase() === 'LOW_STOCK' || r.available <= r.reorderLevel);
}

const day = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' });
const dayTime = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatDay = (iso: string) => iso && !Number.isNaN(Date.parse(iso)) ? day.format(new Date(iso)) : '—';
export const formatDayTime = (iso: string) => iso && !Number.isNaN(Date.parse(iso)) ? dayTime.format(new Date(iso)) : '—';
