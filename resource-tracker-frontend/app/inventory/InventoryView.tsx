'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { fetchResources } from '../../lib/inventory/api';
import { PERMISSIONS, ROLE_LABELS } from '../../lib/inventory/permissions';
import type { ListParams, ResourceList } from '../../lib/inventory/types';
import { useCurrentUser } from '../../lib/useCurrentUser';
import FilterBar, { type Change } from './FilterBar';
import InventoryActions from './InventoryActions';
import ResourceTable from './ResourceTable';

const PAGE_SIZE = 8;

function parseFilters(sp: Pick<URLSearchParams, 'get'>): ListParams {
  return {
    q: sp.get('q') ?? '',
    category: sp.get('category') ?? '',
    department: sp.get('department') ?? '',
    lowStock: sp.get('lowStock') === 'true',
    page: Math.max(1, Number(sp.get('page')) || 1),
    pageSize: PAGE_SIZE,
  };
}

type Result = { key: string; data?: ResourceList; error?: string };

export default function InventoryView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { user, loading: userLoading } = useCurrentUser();

  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState<{ text: string; id: string } | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const paramsString = params.toString();
  const filters = parseFilters(params);
  const key = `${paramsString}|${reload}|${user?.id ?? 'none'}`;

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetchResources(parseFilters(new URLSearchParams(paramsString)), user).then(
      (data) => {
        if (!cancelled) setResult({ key, data });
      },
      (e: unknown) => {
        if (!cancelled) {
          setResult({ key, error: e instanceof Error ? e.message : 'Something went wrong.' });
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [key, paramsString, user]);

  // The URL is the single source of truth for search, filters and page.
  const update = useCallback(
    (changes: Change, mode: 'push' | 'replace' = 'push') => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(changes)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      if (!('page' in changes)) next.delete('page');
      const qs = next.toString();
      router[mode](qs ? `${pathname}?${qs}` : pathname);
    },
    [params, pathname, router]
  );

  if (userLoading || !user) {
    return <p className="p-8 text-[#5f6b66]">Loading...</p>;
  }

  const rule = PERMISSIONS[user.role];
  const data = result?.data;
  const loading = !result || result.key !== key;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const asParam = params.get('as');
  const hasFilters = filters.q || filters.category || filters.department || filters.lowStock;

  const stats: { label: string; value: number; tone?: 'warn' }[] = data
    ? [
        { label: 'Resources', value: data.summary.resources },
        { label: 'Low in stock', value: data.lowStockCount, tone: 'warn' },
        { label: 'Requested', value: data.summary.requested },
        { label: 'Issued', value: data.summary.issued },
        { label: 'Allocated', value: data.summary.allocated },
        { label: 'Received', value: data.summary.received },
      ]
    : [];

  return (
    <>
      <main className="mx-auto max-w-6xl px-6 py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold">Inventory</h1>
            <p className="mt-1 text-sm text-[#5f6b66]">
              {user.name}, {ROLE_LABELS[user.role]}
              {rule.resourceScope === 'department' && user.department
                ? `. Showing resources in ${user.department}.`
                : '. Showing all departments.'}
            </p>
          </div>
          <InventoryActions
            user={user}
            onDone={(text, saved) => {
              setNotice({ text, id: saved.id });
              setReload((n) => n + 1);
            }}
          />
        </div>

        {notice && (
          <p
            role="status"
            className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-[#1f3d36] bg-[#e4ece7] px-4 py-2.5 text-sm"
          >
            <span>Saved: {notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} className="underline">
              Dismiss
            </button>
          </p>
        )}

        {data && (
          <dl className="mt-5 grid grid-cols-2 overflow-hidden rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] sm:grid-cols-3 lg:grid-cols-6">
            {stats.map((s) => (
              <div key={s.label} className="border-[#e3e0d8] px-5 py-3.5 [&:not(:first-child)]:border-l">
                <dt className={`text-sm ${s.tone === 'warn' ? 'text-[#9a4a2f]' : 'text-[#5f6b66]'}`}>
                  {s.label}
                </dt>
                <dd className={`text-2xl font-semibold ${s.tone === 'warn' ? 'text-[#9a4a2f]' : ''}`}>
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-5">
          <FilterBar
            filters={filters}
            facets={data?.facets ?? { categories: [], departments: [] }}
            showDepartment={rule.resourceScope === 'all'}
            onChange={update}
          />
        </div>

        {result?.error && (
          <p role="alert" className="rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-4 py-3 text-sm text-[#7a3a24]">
            {result.error}{' '}
            <button type="button" onClick={() => setReload((n) => n + 1)} className="underline">
              Try again
            </button>
          </p>
        )}

        {loading && !data && !result?.error && (
          <p className="py-10 text-center text-[#5f6b66]">Loading resources...</p>
        )}

        {data && data.items.length === 0 && (
          <div className="rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] py-10 text-center text-[#5f6b66]">
            No resources match your filters.{' '}
            {hasFilters && (
              <button
                type="button"
                className="underline"
                onClick={() => update({ q: null, category: null, department: null, lowStock: null })}
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <ResourceTable
              items={data.items}
              highlightId={notice?.id}
              asParam={asParam}
              dimmed={loading}
            />
            <div className="mt-3 flex items-center justify-between text-sm text-[#5f6b66]">
              <span>
                Showing {(data.page - 1) * data.pageSize + 1} to{' '}
                {(data.page - 1) * data.pageSize + data.items.length} of {data.total} resources
              </span>
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={data.page <= 1}
                  onClick={() => update({ page: data.page - 1 > 1 ? String(data.page - 1) : null })}
                  className="rounded-lg border border-[#1f3d36] bg-white px-3 py-1.5 text-[#1f3d36] disabled:opacity-40"
                >
                  Previous
                </button>
                <span>
                  Page {data.page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={data.page >= totalPages}
                  onClick={() => update({ page: String(data.page + 1) })}
                  className="rounded-lg border border-[#1f3d36] bg-white px-3 py-1.5 text-[#1f3d36] disabled:opacity-40"
                >
                  Next
                </button>
              </span>
            </div>
          </>
        )}
      </main>
    </>
  );
}
