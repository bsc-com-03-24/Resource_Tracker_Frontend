import Link from 'next/link';
import { formatDay, isLowStock } from '../../lib/inventory/format';
import type { Resource } from '../../lib/inventory/types';

type Props = {
  items: Resource[];
  highlightId?: string;
  asParam: string | null;
  dimmed: boolean;
};

export default function ResourceTable({ items, highlightId, asParam, dimmed }: Props) {
  return (
    <div
      className={`overflow-x-auto rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] ${dimmed ? 'opacity-60' : ''}`}
    >
      <table className="w-full min-w-[960px] border-collapse text-sm">
        <caption className="sr-only">Resources in the inventory</caption>
        <thead>
          <tr className="bg-[#f7f5ef] text-left text-[#5f6b66]">
            {['Resource name', 'Category', 'Manufacturer', 'Batch no.', 'Total', 'Available', 'Department', 'Last updated'].map((h) => (
              <th key={h} scope="col" className="border-b border-[#e3e0d8] px-3 py-2.5 font-semibold">
                {h}
              </th>
            ))}
            <th scope="col" className="border-b border-[#e3e0d8] px-3 py-2.5">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id} className={r.id === highlightId ? 'bg-[#e4ece7]' : ''}>
              <td className="border-b border-[#e3e0d8] px-3 py-2.5 font-medium">{r.name}</td>
              <td className="border-b border-[#e3e0d8] px-3 py-2.5">{r.category}</td>
              <td className="border-b border-[#e3e0d8] px-3 py-2.5">{r.manufacturer}</td>
              <td className="border-b border-[#e3e0d8] px-3 py-2.5">{r.batchNumber}</td>
              <td className="border-b border-[#e3e0d8] px-3 py-2.5">{r.total}</td>
              <td className="border-b border-[#e3e0d8] px-3 py-2.5">
                {r.available}
                {isLowStock(r) && (
                  <span className="ml-2 rounded border border-[#9a4a2f] bg-[#f6e3db] px-2 py-0.5 text-xs text-[#9a4a2f]">
                    Low stock
                  </span>
                )}
              </td>
              <td className="border-b border-[#e3e0d8] px-3 py-2.5">{r.department}</td>
              <td className="border-b border-[#e3e0d8] px-3 py-2.5">{formatDay(r.updatedAt)}</td>
              <td className="border-b border-[#e3e0d8] px-3 py-2.5">
                <Link
                  href={`/inventory/${r.id}${asParam ? `?as=${asParam}` : ''}`}
                  className="text-[#9a4a2f] underline"
                >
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
