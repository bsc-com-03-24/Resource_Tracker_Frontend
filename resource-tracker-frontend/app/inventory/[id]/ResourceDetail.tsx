'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { fetchAssetHistory, fetchResource } from '../../../lib/inventory/api';
import { formatDayTime, isLowStock } from '../../../lib/inventory/format';
import { inventoryRole, PERMISSIONS, inventoryRoleLabel } from '../../../lib/inventory/permissions';
import type { AssetMovement, MovementType, ResourceWithHistory } from '../../../lib/inventory/types';
import { useCurrentUser } from '../../../lib/useCurrentUser';
import InventoryActions from '../../../components/inventory/InventoryActions';
import { useSelectedResources } from '../../../components/inventory/useSelectedResources';

type Result = { key: string; data?: ResourceWithHistory; error?: string };

const MOVEMENTS: MovementType[] = ['Requested', 'Allocated', 'Received'];

export default function ResourceDetail({ id }: { id: string }) {
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [assetHistory, setAssetHistory] = useState<{ assetId: number; events: AssetMovement[] } | null>(null);
  const [assetHistoryLoading, setAssetHistoryLoading] = useState<number | null>(null);
  const [assetHistoryError, setAssetHistoryError] = useState('');
  const selection = useSelectedResources(user?.id ?? 0);

  const key = `${id}|${reload}|${user?.id ?? 'none'}`;

  useEffect(() => {
    if (!user || user.role === 'admin') return;
    let cancelled = false;
    fetchResource(id, user).then(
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
  }, [key, id, user]);

  if (userLoading || !user) return <p className="p-8 text-[#5f6b66]">Loading...</p>;
  if (user.role === 'admin') {
    return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-semibold">Access restricted</h1><p className="mt-2 text-sm">Your role cannot access inventory.</p></main>;
  }

  const backHref = '/inventory';
  const data = result?.data;
  const scope = PERMISSIONS[inventoryRole(user.role)].historyScope;
  const isTeamLead = inventoryRole(user.role) === 'team_lead';
  const card = 'rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] p-5';
  const cell = 'border-b border-[#e3e0d8] px-3 py-2.5';

  async function toggleAssetHistory(assetId: number) {
    if (assetHistory?.assetId === assetId) {
      setAssetHistory(null);
      setAssetHistoryError('');
      return;
    }
    setAssetHistoryLoading(assetId);
    setAssetHistoryError('');
    try {
      const events = await fetchAssetHistory(assetId);
      setAssetHistory({ assetId, events });
    } catch (error) {
      setAssetHistoryError(error instanceof Error ? error.message : 'Unable to load asset history.');
    } finally {
      setAssetHistoryLoading(null);
    }
  }

  return (
    <>
      <main className="mx-auto max-w-6xl px-6 py-6">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#2a4d45] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f3d36]"
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back to inventory
        </Link>

        {result?.error && (
          <p role="alert" className="mt-4 rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-4 py-3 text-sm text-[#7a3a24]">
            {result.error}
          </p>
        )}

        {!data && !result?.error && <p className="mt-6 text-[#5f6b66]">Loading resource...</p>}

        {data && (
          <>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-semibold">{data.resource.name}</h1>
                {isLowStock(data.resource) && (
                  <span className="mt-2 inline-block rounded border border-[#9a4a2f] bg-[#f6e3db] px-2 py-0.5 text-xs text-[#9a4a2f]">
                    Low stock
                  </span>
                )}
              </div>
              <InventoryActions
                user={user}
                resource={data.resource}
                assets={data.assets}
                onDone={(text) => {
                  setNotice(text);
                  setReload((n) => n + 1);
                }}
              />
              {isTeamLead && (
                <button
                  type="button"
                  onClick={() => selection.toggle(data.resource)}
                  className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#2a4d45]"
                >
                  {selection.isSelected(data.resource.id) ? 'Deselect resource' : 'Select resource'}
                </button>
              )}
            </div>

            {isTeamLead && (
              <section className={`${card} relative mt-4`} aria-labelledby="selected-resources">
                <div>
                  <div>
                    <h2 id="selected-resources" className="pr-72 font-semibold">
                      Selected resources ({selection.selected.length})
                    </h2>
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
                  </div>
                </div>
                <button
                  type="button"
                  disabled={selection.selected.length === 0}
                  onClick={() => {
                    selection.sendToRequest();
                    router.push('/requests/team-lead?fromInventory=1');
                  }}
                  className={`absolute right-5 top-3 rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-sm ${selection.selected.length > 0
                    ? 'bg-[#1f3d36] hover:bg-[#2a4d45]'
                    : 'bg-[#1f3d36] opacity-50'
                    }`}
                >
                  Send selected to request page
                </button>
              </section>
            )}

            {notice && (
              <p role="status" className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-[#1f3d36] bg-[#e4ece7] px-4 py-2.5 text-sm">
                <span>Saved: {notice}</span>
                <button type="button" onClick={() => setNotice('')} className="underline">
                  Dismiss
                </button>
              </p>
            )}

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <section className={card} aria-labelledby="details-h">
                <h2 id="details-h" className="mb-2 text-base font-semibold">Details</h2>
                <dl className="text-sm">
                  {[
                    ['Resource type', data.resource.type],
                    ['Category', data.resource.category],
                    ['Resource code', data.resource.code || '—'],
                    ['Tracking method', data.resource.trackingMethod],
                    ['Unit of measure', data.resource.unitOfMeasure],
                    ['Description', data.resource.description],
                    ['Location', data.resource.location],
                    ['Status', data.resource.status],
                    ['Active', data.resource.active ? 'Yes' : 'No'],
                    ...(data.resource.trackingMethod === 'INDIVIDUAL'
                      ? [
                          ['Registered assets', String(data.resource.assetCounts?.totalRegistered ?? data.assets.length)],
                          ['Available assets', String(data.resource.assetCounts?.available ?? data.resource.available)],
                          ['Reserved assets', String(data.resource.assetCounts?.reserved ?? data.resource.reserved)],
                          ['Issued assets', String(data.resource.assetCounts?.issued ?? 0)],
                          ['Return pending', String(data.resource.assetCounts?.returnPending ?? 0)],
                          ['Damaged assets', String(data.resource.assetCounts?.damaged ?? 0)],
                          ['Missing assets', String(data.resource.assetCounts?.missing ?? 0)],
                          ['Disposed assets', String(data.resource.assetCounts?.disposed ?? 0)],
                        ]
                      : []),
                    ['Total quantity', data.resource.type === 'EXTERNAL' ? 'Not tracked' : String(data.resource.total)],
                    ['Available quantity', data.resource.type === 'EXTERNAL' ? 'Not tracked' : String(data.resource.available)],
                    ['Reserved quantity', data.resource.type === 'EXTERNAL' ? 'Not tracked' : String(data.resource.reserved)],
                    ['Unavailable quantity', data.resource.type === 'EXTERNAL' ? 'Not tracked' : String(data.resource.unavailable)],
                    ['Department', data.resource.department],
                    ['Preferred vendor', data.resource.preferredVendor || '—'],
                    ['Last updated', formatDayTime(data.resource.updatedAt)],
                  ].map(([k, v]) => (
                    <div key={k} className="flex border-b border-[#e3e0d8] py-2.5">
                      <dt className="w-2/5 font-semibold text-[#5f6b66]">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className={card} aria-labelledby="move-h">
                <h2 id="move-h" className="mb-2 text-base font-semibold">Movement summary</h2>
                <dl className="text-sm">
                  {MOVEMENTS.map((m) => (
                    <div key={m} className="flex border-b border-[#e3e0d8] py-2.5">
                      <dt className="w-2/5 font-semibold text-[#5f6b66]">{m}</dt>
                      <dd>
                        {data.history.filter((h) => h.type === m).reduce((sum, h) => sum + h.quantity, 0)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>

            {data.resource.trackingMethod === 'INDIVIDUAL' && (
              <section className={`${card} mt-5`} aria-labelledby="assets-h">
                <h2 id="assets-h" className="mb-2 text-base font-semibold">
                  Registered assets ({data.assets.length})
                </h2>
                {data.assets.length === 0 ? (
                  <p className="py-3 text-sm text-[#5f6b66]">No physical assets have been registered for this resource.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#f7f5ef] text-left text-[#5f6b66]">
                          {['Asset code', 'Serial number', 'Status', 'Location', 'Assigned user', 'History'].map((heading) => (
                            <th key={heading} scope="col" className={`${cell} font-semibold`}>{heading}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {data.assets.map((asset) => (
                          <tr key={asset.id}>
                            <td className={cell}>{asset.assetCode}</td>
                            <td className={cell}>{asset.serialNumber || '—'}</td>
                            <td className={cell}>{asset.status}</td>
                            <td className={cell}>{asset.location || '—'}</td>
                            <td className={cell}>{asset.assignedUserId ?? '—'}</td>
                            <td className={cell}>
                              <button
                                type="button"
                                onClick={() => void toggleAssetHistory(asset.id)}
                                disabled={assetHistoryLoading === asset.id}
                                className="text-[#9a4a2f] underline disabled:opacity-50"
                              >
                                {assetHistoryLoading === asset.id
                                  ? 'Loading…'
                                  : assetHistory?.assetId === asset.id
                                    ? 'Hide'
                                    : 'View'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {assetHistoryError && <p role="alert" className="mt-3 text-sm text-[#7a3a24]">{assetHistoryError}</p>}
                {assetHistory && (
                  <div className="mt-4 rounded-lg border border-[#e3e0d8] p-3">
                    <h3 className="font-medium">Asset movement history</h3>
                    {assetHistory.events.length === 0 ? (
                      <p className="mt-2 text-sm text-[#5f6b66]">No asset events recorded.</p>
                    ) : (
                      <ul className="mt-2 space-y-2 text-sm">
                        {assetHistory.events.map((event) => (
                          <li key={event.id} className="border-t border-[#e3e0d8] pt-2">
                            <span className="font-medium">{event.type}</span>
                            {' · '}{event.previousStatus ?? '—'} → {event.newStatus}
                            {' · '}{event.reason}
                            {event.createdAt && ` · ${formatDayTime(event.createdAt)}`}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </section>
            )}

            <section className={`${card} mt-5`} aria-labelledby="hist-h">
            <h2 id="hist-h" className="text-base font-semibold">Movement history</h2>
              <p className="mb-3 mt-1 text-sm text-[#5f6b66]">
                {scope === 'all' && 'All recorded movements for this resource.'}
                {scope === 'department' && "Movements in your department."}
                {scope === 'own' && 'Only the entries you recorded.'}
              </p>
              {data.history.length === 0 ? (
                <p className="py-4 text-sm text-[#5f6b66]">No history to show yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#f7f5ef] text-left text-[#5f6b66]">
                        {['Date', 'Action', 'Quantity', 'Asset / team', 'Status change'].map((h) => (
                          <th key={h} scope="col" className={`${cell} font-semibold`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.history.map((h) => (
                        <tr key={h.id}>
                          <td className={cell}>{formatDayTime(h.date)}</td>
                          <td className={cell}>{h.type}</td>
                          <td className={cell}>{h.quantity}</td>
                          <td className={cell}>{h.assetCode ?? h.party ?? '—'}</td>
                          <td className={cell}>
                            {h.previousAssetStatus || h.newAssetStatus
                              ? `${h.previousAssetStatus ?? '—'} → ${h.newAssetStatus ?? '—'}`
                              : h.reason ?? (h.recordedBy ? inventoryRoleLabel(h.recordedBy) : '—')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
