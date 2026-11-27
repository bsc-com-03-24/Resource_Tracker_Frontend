import Link from 'next/link';
import { formatDay, isLowStock } from '../../lib/inventory/format';
import type { Resource } from '../../lib/inventory/types';

type Props = {
  items: Resource[];
  highlightId?: string;
  dimmed: boolean;
  selectedIds?: Set<string>;
  onToggle?: (resource: Resource) => void;
};

const cell = 'border-b border-[#e3e0d8] px-3 py-2.5';

// The list shows only the basics. Manufacturer, batch number, total and
// available quantity are on the resource's detail page ("View").
export default function ResourceTable({ items, highlightId, dimmed, selectedIds, onToggle }: Props) {
  return (
    <div
      className={`overflow-x-auto rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] ${dimmed ? 'opacity-60' : ''}`}
    >
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <caption className="sr-only">Resources in the inventory</caption>
        <thead>
          <tr className="bg-[#f7f5ef] text-left text-[#5f6b66]">
            {onToggle && <th scope="col" className={cell}>Select</th>}
            {['Resource name', 'Category', 'Department', 'Last updated'].map((h) => (
              <th key={h} scope="col" className={`${cell} font-semibold`}>
                {h}
              </th>
            ))}
            <th scope="col" className={cell}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id} className={r.id === highlightId ? 'bg-[#e4ece7]' : ''}>
              {onToggle && (
                <td className={cell}>
                  <input
                    type="checkbox"
                    checked={selectedIds?.has(r.id) ?? false}
                    onChange={() => onToggle(r)}
                    aria-label={`${selectedIds?.has(r.id) ? 'Deselect' : 'Select'} ${r.name}`}
                  />
                </td>
              )}
              <td className={`${cell} font-medium`}>
                {r.name}
                <span className="ml-2 rounded border border-[#b9b5aa] px-1.5 py-0.5 text-xs font-normal text-[#5f6b66]">{r.type || 'UNKNOWN'}</span>
                {r.type === 'INTERNAL' && (
                  <span className="ml-2 rounded border border-[#b9b5aa] px-1.5 py-0.5 text-xs font-normal text-[#5f6b66]">
                    {r.trackingMethod === 'INDIVIDUAL' ? 'Individually tracked' : 'Quantity tracked'}
                  </span>
                )}
                <span className="ml-2 text-xs font-normal text-[#5f6b66]">
                  {r.type === 'EXTERNAL'
                    ? 'Shared catalogue'
                    : `${r.available}${r.trackingMethod === 'INDIVIDUAL' ? ' assets' : ''} available`}
                </span>
                {isLowStock(r) && (
                  <span className="ml-2 rounded border border-[#9a4a2f] bg-[#f6e3db] px-2 py-0.5 text-xs font-normal text-[#9a4a2f]">
                    Low stock
                  </span>
                )}
              </td>
              <td className={cell}>{r.category}</td>
              <td className={cell}>{r.department}</td>
              <td className={cell}>{formatDay(r.updatedAt)}</td>
              <td className={`${cell} text-right`}>
                <Link href={`/inventory/${r.id}`} className="text-[#9a4a2f] underline">
                  View<span className="sr-only"> {r.name}</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
