'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardShell } from '../../../components/dashboard/DashboardShell';
import { registerUser, type Role } from '../../../lib/auth';
import { dashboardFor } from '../../../lib/auth';
import { useCurrentUser } from '../../../lib/useCurrentUser';

const roles: { value: Role; label: string }[] = [
  { value: 'team_lead', label: 'Team Lead' },
  { value: 'line_manager', label: 'Line Manager' },
  { value: 'department_manager', label: 'Department Manager' },
  { value: 'managing_director', label: 'Managing Director' },
];

const navigation = [
  { label: 'Dashboard', href: '/dashboard/executive', icon: 'home' as const },
  { label: 'Requests', href: '/requests', icon: 'requests' as const },
  { label: 'Inventory', href: '/inventory', icon: 'resources' as const },
  { label: 'Notifications', href: '/Notifications', icon: 'activity' as const },
  { label: 'Audit Trail', href: '/app/audit-trail', icon: 'history' as const },
  { label: 'Users', href: '/users', icon: 'user' as const},
];

export default function RegisterUserPage() {
  const router = useRouter();
  const { user, loading } = useCurrentUser();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('team_lead');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user && user.role !== 'managing_director') {
      router.replace(dashboardFor(user.role));
    }
  }, [loading, router, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!name.trim() || !email.trim()) {
      setError('Enter the user’s name and email address.');
      return;
    }

    setSubmitting(true);
    const result = await registerUser({
      name: name.trim(),
      email: email.trim(),
      role,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setMessage(`${name.trim()} was registered successfully as ${roles.find((item) => item.value === role)?.label}.`);
    setName('');
    setEmail('');
    setRole('team_lead');
  }

  if (loading || !user || user.role !== 'managing_director') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-4 text-sm text-stone-600">
        {loading ? 'Verifying access…' : 'Redirecting…'}
      </main>
    );
  }

  return (
    <DashboardShell
      role="managing_director"
      userName={user.name}
      context="Managing Director · Organization"
      navigation={navigation}
    >
      <div className="mx-auto max-w-2xl">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold text-stone-900">Register a user</h1>
          <p className="mt-1 text-sm text-stone-600">
            Create an account and assign one of the approved system roles.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
        >
          {error && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
              {message}
            </p>
          )}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-stone-800">
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm text-stone-900 focus-visible:outline-2 focus-visible:outline-teal-700"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-stone-800">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm text-stone-900 focus-visible:outline-2 focus-visible:outline-teal-700"
            />
          </div>

          <div>
            <label htmlFor="role" className="block text-sm font-medium text-stone-800">
              System role
            </label>
            <select
              id="role"
              name="role"
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
              className="mt-1 block w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              {roles.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-teal-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Registering…' : 'Register user'}
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
