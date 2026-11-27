'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { fetchResources } from '../../lib/inventory/api';
import { inventoryRole, PERMISSIONS, inventoryRoleLabel, type InventoryRole } from '../../lib/inventory/permissions';
import type { ListParams, ResourceList } from '../../lib/inventory/types';
import { useCurrentUser } from '../../lib/useCurrentUser';
import FilterBar, { type Change } from './FilterBar';
import ResourceTable from './ResourceTable';
import InventoryReturnWorkflow from './InventoryReturnWorkflow';
import { useSelectedResources } from './useSelectedResources';
import { getAllDepartments, type DepartmentRecord } from '../../app/api/departmentsApi';
import PageSkeleton from '@/components/ui/PageSkeleton';

const PAGE_SIZE = 8;

function parseFilters(sp: Pick<URLSearchParams, 'get'>): ListParams {
  return {
    q: sp.get('q') ?? '',
    category: sp.get('category') ?? '',
    department: sp.get('department') ?? '',
    lowStock: sp.get('lowStock') === 'true',
    page: Math.max(0, Math.floor(Number(sp.get('page')) || 0)),
    size: PAGE_SIZE,
  };
}

type Result = { key: string; data?: ResourceList; error?: string };

export default function InventoryView({ expectedRole }: { expectedRole?: InventoryRole }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { user, loading: userLoading } = useCurrentUser();

  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState<{ text: string; id: string } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [departmentError, setDepartmentError] = useState('');
  const [showManagerReturns, setShowManagerReturns] = useState(false);

  const paramsString = params.toString();
  const filters = parseFilters(params);
  const key = `${paramsString}|${reload}|${user?.id ?? 'none'}`;
  const actualRole = user ? inventoryRole(user.role) : null;
  const selection = useSelectedResources(user?.id ?? 0);

  useEffect(() => {
    if (user && expectedRole && actualRole !== expectedRole) {
      router.replace(`/inventory/${actualRole === 'team_lead' ? 'team-lead' : actualRole === 'department_manager' ? 'department-manager' : 'managing-director'}`);
    }
  }, [actualRole, expectedRole, router, user]);

  useEffect(() => {
    if (!user || user.role === 'admin') return;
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

  useEffect(() => {
    if (!user || user.role === 'admin') return;
    let cancelled = false;
    getAllDepartments().then(value => {
      if (!cancelled) setDepartments(value);
    }).catch(error => {
      if (!cancelled) setDepartmentError(error instanceof Error ? error.message : 'Unable to load department options.');
    });
    return () => { cancelled = true; };
  }, [user]);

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

  if (userLoading || !user || (expectedRole && actualRole !== expectedRole)) {
    return <PageSkeleton />;
  }
  if (user.role === 'admin') {
    return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-semibold">Access restricted</h1><p className="mt-2 text-sm">Your role cannot access inventory.</p></main>;
  }

  const rule = PERMISSIONS[user.role];
  const isTeamLead = inventoryRole(user.role) === 'team_lead';
  const data = result?.data;
  const loading = !result || result.key !== key;
  const totalPages = data ? Math.max(1, data.totalPages) : 1;
  const hasFilters = filters.q || filters.category || filters.department || filters.lowStock;

  const stats: { label: string; value: number | string; tone?: 'warn' }[] = data
    ? [
      { label: 'Resources', value: data.summary.resources ?? data.totalElements },
      { label: 'Low in stock', value: data.lowStockCount ?? '—', tone: 'warn' },
      { label: 'Requested', value: data.summary.requested ?? '—' },
      { label: 'Allocated', value: data.summary.allocated ?? '—' },
      { label: 'Received', value: data.summary.received ?? '—' },
    ]
    : [];

  return (
    <>
      <main className="mx-auto max-w-6xl px-6 py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold">Inventory</h1>
            <p className="mt-1 text-sm text-[#5f6b66]">
              {user.name}, {inventoryRoleLabel(user.role)}
              {rule.resourceScope === 'department' && user.department
                ? `. Showing resources in ${user.department}.`
                : '. Showing all departments.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isTeamLead && (
              <InventoryReturnWorkflow
                user={user}
                onUpdated={(text) => {
                  setNotice({ text, id: '' });
                  setReload((current) => current + 1);
                }}
              />
            )}
            {user.role === 'department_manager' && (
              <button
                type="button"
                onClick={() => setShowManagerReturns(true)}
                className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2a4d45]"
              >
                Confirm Resource Return
              </button>
            )}
            {rule.actions.includes('addResource') && (
              <Link
                href="/inventory/managing-director/add"
                className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2a4d45]"
              >
                Add resource
              </Link>
            )}
          </div>
        </div>
        {user.role === 'department_manager' && showManagerReturns && (
          <InventoryReturnWorkflow
            user={user}
            inlineOpen={showManagerReturns}
            onClose={() => setShowManagerReturns(false)}
            onUpdated={(text) => {
              setNotice({ text, id: '' });
              setReload((current) => current + 1);
            }}
          />
        )}
        {!(user.role === 'department_manager' && showManagerReturns) && (
          <>
        {isTeamLead && (
          <section className="relative mt-4 rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] p-4" aria-labelledby="selected-resources">
            <div>
              <div>
                <h2 id="selected-resources" className="pr-72 font-semibold">Selected resources ({selection.selected.length})</h2>
                {selection.selected.length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-2 text-sm text-[#5f6b66]">
                    {selection.selected.map((resource) => (
                      <li key={resource.id} className="relative rounded bg-[#e4ece7] px-3 py-2 pr-7">
                        {resource.name}
                        <button
                          type="button"
                          onClick={() => selection.deselect(resource.id)}
                          aria-label={`Deselect ${resource.name}`}
                          title={`Deselect ${resource.name}`}
                          className="absolute right-0.5 top-0.5 flex size-5 items-center justify-center rounded-full bg-[#1f3d36] text-xs font-bold leading-none text-white shadow-sm hover:bg-[#2a4d45]"
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={selection.selected.length === 0}
              onClick={() => {
                selection.sendToRequest();
                router.push('/requests/team-lead?fromInventory=1');
              }}
              className={`absolute right-4 top-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-sm ${selection.selected.length > 0
                ? 'bg-[#1f3d36] hover:bg-[#2a4d45]'
                : 'bg-[#1f3d36] opacity-50'
                }`}
            >
              Send selected to request page
            </button>
          </section>
        )}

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

        {data && actualRole !== 'department_manager' && (
          <dl className="mt-5 grid grid-cols-2 overflow-hidden rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] sm:grid-cols-3 lg:grid-cols-5">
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

        {departmentError && <p role="alert" className="rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-4 py-3 text-sm text-[#7a3a24]">Could not load department filter options: {departmentError}</p>}
        <div className="mt-5">
          <FilterBar
            filters={filters}
            departments={departments}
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
          <PageSkeleton contentOnly />
        )}

        {data && data.content.length === 0 && (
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

        {data && data.content.length > 0 && (
          <>
            <ResourceTable
              items={data.content}
              highlightId={notice?.id}
              dimmed={loading}
              selectedIds={isTeamLead ? new Set(selection.selected.map((resource) => resource.id)) : undefined}
              onToggle={isTeamLead ? selection.toggle : undefined}
            />
            <div className="mt-3 flex items-center justify-between text-sm text-[#5f6b66]">
              <span>
                Showing {data.page * data.size + 1} to{' '}
                {data.page * data.size + data.content.length} of {data.totalElements} resources
              </span>
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={data.page <= 0}
                  onClick={() => update({ page: data.page > 1 ? String(data.page - 1) : null })}
                  className="rounded-lg border border-[#1f3d36] bg-white px-3 py-1.5 text-[#1f3d36] disabled:opacity-40"
                >
                  Previous
                </button>
                <span>
                  Page {data.page + 1} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={data.page >= totalPages - 1}
                  onClick={() => update({ page: String(data.page + 1) })}
                  className="rounded-lg border border-[#1f3d36] bg-white px-3 py-1.5 text-[#1f3d36] disabled:opacity-40"
                >
                  Next
                </button>
              </span>
            </div>
          </>
        )}
          </>
        )}
      </main>
    </>
  );
}
