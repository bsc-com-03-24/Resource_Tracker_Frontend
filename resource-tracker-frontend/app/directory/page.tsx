'use client';

import { useEffect, useState } from 'react';
import {
  getUserDirectory,
  type UserDirectoryEntry,
} from '@/lib/usersApi';

export default function DirectoryPage() {
  const [people, setPeople] = useState<UserDirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getUserDirectory()
      .then((directory) => {
        if (!cancelled) setPeople(directory);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load the user directory.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold">User directory</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Active colleagues, their departments, teams, and projects.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        {loading ? (
          <p className="p-5 text-sm text-muted-foreground">Loading directory…</p>
        ) : people.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">
            No active users are available.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-surface-variant text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Team</th>
                  <th className="px-5 py-3">Project</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {people.map((person) => (
                  <tr key={person.id}>
                    <td className="px-5 py-4 font-medium">{person.name}</td>
                    <td className="px-5 py-4">{person.email}</td>
                    <td className="px-5 py-4">{person.department}</td>
                    <td className="px-5 py-4">{person.teams.join(', ') || '—'}</td>
                    <td className="px-5 py-4">{person.projects.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
