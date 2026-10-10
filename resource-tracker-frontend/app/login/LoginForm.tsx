'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { login, dashboardFor } from '../../lib/auth';

const inputBase =
  'mt-1 block w-full rounded-md border bg-white px-3 py-2 text-base text-stone-900 ' +
  'placeholder:text-stone-400 focus-visible:outline-2 focus-visible:outline-offset-1 ' +
  'focus-visible:outline-teal-700';

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ username: false, password: false });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const usernameError =
    touched.username && !username.trim() ? 'Enter your username' : '';
  const passwordError =
    touched.password && !password ? 'Enter your password' : '';

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');
    setTouched({ username: true, password: true });

    if (!username.trim() || !password) return;

    setSubmitting(true);
    const result = await login(username.trim(), password);
    setSubmitting(false);

    if (!result.ok) {
  setFormError(result.message);
  setPassword('');
  setTouched((t) => ({ ...t, password: false }));
  return;
}

    const next = params.get('next');
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
    router.replace(safeNext ?? dashboardFor(result.user.role));
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-6 rounded-xl border border-stone-200 bg-white p-6"
    >
      {formError && (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {formError}
        </p>
      )}

      <div>
        <label htmlFor="username" className="text-sm font-medium text-stone-800">
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, username: true }))}
          aria-invalid={!!usernameError}
          aria-describedby={usernameError ? 'username-error' : undefined}
          className={`${inputBase} ${usernameError ? 'border-red-500' : 'border-stone-300'}`}
        />
        {usernameError && (
          <p id="username-error" className="mt-1 text-sm text-red-700">
            {usernameError}
          </p>
        )}
      </div>

      <div className="mt-4">
        <label htmlFor="password" className="text-sm font-medium text-stone-800">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            aria-invalid={!!passwordError}
            aria-describedby={passwordError ? 'password-error' : undefined}
            className={`${inputBase} pr-16 ${passwordError ? 'border-red-500' : 'border-stone-300'}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-pressed={showPassword}
            className="absolute right-2 top-1/2 mt-0.5 -translate-y-1/2 rounded px-2 py-1 text-sm text-teal-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
        {passwordError && (
          <p id="password-error" className="mt-1 text-sm text-red-700">
            {passwordError}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 w-full rounded-md bg-teal-800 px-4 py-2.5 text-base font-medium text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Logging in...' : 'Log in'}
      </button>

      <p className="mt-4 text-center text-sm text-stone-600">
        New here?{' '}
        <Link href="/register" className="font-medium text-teal-800 underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

