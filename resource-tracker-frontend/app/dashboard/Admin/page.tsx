'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { getAllUsers } from '@/lib/users/api';
import { getAuditEntries } from '@/lib/audit/api';

import type { ManagedUser } from '@/types/users';
import type { AuditEntry } from '@/types/audit';

import {
  MetricCard,
  PageHeading,
  Panel,
  EmptyMessage,
} from '../_components/DashboardUI';

interface DashboardData {
  users: ManagedUser[] | null;
  auditEntries: AuditEntry[] | null;
  totalAuditEvents: number | null;
  userError: string | null;
  auditError: string | null;
}

const initialData: DashboardData = {
  users: null,
  auditEntries: null,
  totalAuditEvents: null,
  userError: null,
  auditError: null,
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

function displayValue(value: string | null | undefined) {
  return value?.trim() || 'Not available';
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData>(initialData);

  useEffect(() => {
    let cancelled = false;

    getAllUsers()
      .then((users) => {
        if (!cancelled) {
          setData((current) => ({
            ...current,
            users,
            userError: null,
          }));
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setData((current) => ({
            ...current,
            userError:
              error instanceof Error
                ? error.message
                : 'Unable to load users.',
          }));
        }
      });

    getAuditEntries({ page: 0, size: 5 })
      .then((response: { content: AuditEntry[]; totalElements: number }) => {
        if (!cancelled) {
          setData((current) => ({
            ...current,
            auditEntries: response.content,
            totalAuditEvents: response.totalElements,
            auditError: null,
          }));
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setData((current) => ({
            ...current,
            auditError:
              error instanceof Error
                ? error.message
                : 'Unable to load audit activity.',
          }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const totalUsers = data.users?.length ?? null;

  const activeUsers =
    data.users?.filter((user) => user.active).length ?? null;

  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeading
        title="Admin Dashboard"
        description="Manage user accounts and monitor system activity."
        action={
          <span className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
            <span className="h-2 w-2 rounded-full bg-teal-700" />
            System Administration
          </span>
        }
      />

      {/* Dashboard statistics */}
      <section
        aria-label="System overview"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Total users"
          value={
            data.userError
              ? 'Unavailable'
              : totalUsers === null
                ? 'Loading...'
                : totalUsers
          }
          detail="Registered accounts"
        />

        <MetricCard
          label="Active users"
          value={
            data.userError
              ? 'Unavailable'
              : activeUsers === null
                ? 'Loading...'
                : activeUsers
          }
          detail="Accounts currently active"
        />

        <MetricCard
          label="Audit events"
          value={
            data.auditError
              ? 'Unavailable'
              : data.totalAuditEvents === null
                ? 'Loading...'
                : data.totalAuditEvents
          }
          detail="Recorded system events"
        />

        <MetricCard
        label="Latest activity"
        value={
          data.auditError
            ? 'Unavailable'
            : data.auditEntries === null
              ? 'Loading...'
              : data.auditEntries.length === 0
                ? 'None recorded'
                : formatDate(data.auditEntries[0].occurredAt)
        }
        detail="Most recent recorded event"
      />
      </section>

      {/* API errors */}
      {data.userError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          Users: {data.userError}
        </div>
      )}

      {data.auditError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          Audit Trail: {data.auditError}
        </div>
      )}

      {/* Main dashboard sections */}
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel
          title="User Management"
          action={
            <Link
              href="/users"
              className="text-sm font-medium text-teal-800 hover:text-teal-950"
            >
              View users
            </Link>
          }
        >
          <p className="text-sm text-stone-600">
            Manage registered accounts, their roles and account status.
          </p>

          <div className="mt-4">
            <Link
              href="/users"
              className="inline-flex items-center rounded-lg bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Open User Management
            </Link>
          </div>
        </Panel>

        <Panel
          title="Audit Trail"
          action={
            <Link
              href="/audit-trail"
              className="text-sm font-medium text-teal-800 hover:text-teal-950"
            >
              View all
            </Link>
          }
        >
          <p className="text-sm text-stone-600">
            Monitor recorded actions and changes across the system.
          </p>

          <div className="mt-4">
            <Link
              href="/audit-trail"
              className="inline-flex items-center rounded-lg bg-teal-900 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Open Audit Trail
            </Link>
          </div>
        </Panel>
      </div>

      {/* Recent audit activity */}
      <div className="mt-5">
        <Panel
          title="Recent Audit Activity"
          action={
            <Link
              href="/audit-trail"
              className="text-sm font-medium text-teal-800 hover:text-teal-950"
            >
              Full audit log
            </Link>
          }
        >
          {data.auditError ? (
            <EmptyMessage>
              Audit activity could not be loaded.
            </EmptyMessage>
          ) : data.auditEntries === null ? (
            <EmptyMessage>
              Loading audit activity...
            </EmptyMessage>
          ) : data.auditEntries.length === 0 ? (
            <EmptyMessage>
              No audit activity has been recorded.
            </EmptyMessage>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-xs text-stone-500">
                    <th className="px-3 py-3 font-medium">Date</th>
                    <th className="px-3 py-3 font-medium">Actor role</th>
                    <th className="px-3 py-3 font-medium">Action</th>
                    <th className="px-3 py-3 font-medium">Item type</th>
                    <th className="px-3 py-3 font-medium">Item ID</th>
                  </tr>
                </thead>

                <tbody>
                  {data.auditEntries.map((entry) => (
                    <tr
                      key={entry.id}
                      className="border-b border-stone-100 last:border-0"
                    >
                      <td className="px-3 py-3 text-stone-600">
                        {formatDate(entry.occurredAt)}
                      </td>

                      <td className="px-3 py-3 text-stone-700">
                        {displayValue(entry.actorRole)}
                      </td>

                      <td className="px-3 py-3 font-medium text-teal-950">
                        {displayValue(entry.action)}
                      </td>

                      <td className="px-3 py-3 text-stone-700">
                        {displayValue(entry.itemType)}
                      </td>

                      <td className="px-3 py-3 text-stone-600">
                        {displayValue(entry.itemId)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </main>
  );
}